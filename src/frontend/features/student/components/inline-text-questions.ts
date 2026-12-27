import type { StudentQuestion, StudentSection } from "../types";

export type GapQuestion = Pick<
  StudentQuestion,
  "numbers" | "type" | "answer_format" | "content"
>;

const INLINE_TEXT_TYPES = new Set<string>([
  "SENTENCE_COMPLETION",
  "SUMMARY_COMPLETION",
  "NOTE_COMPLETION",
  "FORM_COMPLETION",
  "TABLE_COMPLETION",
  "FLOW_CHART_COMPLETION",
]);

type InlineGroup<T extends GapQuestion> = Pick<
  StudentSection["question_groups"][number],
  "content" | "image" | "options"
> & {
  questions: readonly T[];
};


/**
 * Normalize supported legacy markers for presentation only.
 * Never modify stored question content.
 */
export function normalizeGapContent(content: string): string {
  return content.replace(
    /\[([1-9]\d*)[ \t]*:[ \t]*_{3,}[ \t]*\]/g,
    (_, number: string) => "{{gap:" + number + "}}",
  );
}

/**
 * Restore paired boolean instructions when extraction
 * produced three labels followed by three definitions.
 */
export function formatBooleanInstruction(
  instruction: string | null,
): string | null {
  if (!instruction) return instruction;

  const lines = instruction.replace(/\r\n/g, "\n").split("\n");

  for (let i = 0; i + 5 < lines.length; i++) {
    const labels = [0, 2, 4].map(
      (offset) => lines[i + offset].trim(),
    );

    const definitions = [1, 3, 5].map(
      (offset) => lines[i + offset].trim(),
    );

    const validLabels =
      labels.join("|") === "TRUE|FALSE|NOT GIVEN" ||
      labels.join("|") === "YES|NO|NOT GIVEN";

    if (
      validLabels &&
      definitions.every((line) => /^if\s+/i.test(line))
    ) {
      const prefix = lines.slice(0, i);

      return [
        ...prefix,
        ...(prefix.length && prefix[prefix.length - 1].trim()
          ? [""]
          : []),
        ...labels.map(
          (label, index) =>
            "**" + label + "** - " + definitions[index],
        ),
        ...lines.slice(i + 6),
      ].join("\n");
    }
  }

  for (let i = 0; i + 5 < lines.length; i++) {
    const labels = lines.slice(i, i + 3).map(
      (line) => line.trim(),
    );

    const validLabels =
      labels.join("|") === "TRUE|FALSE|NOT GIVEN" ||
      labels.join("|") === "YES|NO|NOT GIVEN";

    if (!validLabels) continue;

    const definitions = lines.slice(i + 3, i + 6).map(
      (line) => line.trim(),
    );

    if (!definitions.every((line) => /^if\s+/i.test(line))) {
      continue;
    }

    const paired = labels.map(
      (label, index) =>
        "**" + label + "** - " + definitions[index],
    );

    return [
      ...lines.slice(0, i),
      "",
      ...paired,
      ...lines.slice(i + 6),
    ].join("\n");
  }

  return instruction;
}


/**
 * Only enable inline rendering for simple rectangular
 * Markdown tables whose GAPs are inside body cells.
 */
function isSafeInlineTable(content: string): boolean {
  const blocks = content.trim().split(/\n\s*\n/);

  const tables = blocks.filter((block) => {
    const lines = block.trim().split("\n");
    return lines.length > 1 &&
      /^\s*\|?\s*:?-{3,}/.test(lines[1]);
  });

  if (tables.length !== 1) return false;

  const lines = tables[0].trim().split("\n");

  if (
    lines.length < 3 ||
    !lines.every((line) => /^\s*\|.*\|\s*$/.test(line)) ||
    lines.some((line) => /\\\|/.test(line))
  ) {
    return false;
  }

  const rows = lines.map((line) =>
    line.trim().slice(1, -1).split("|").map(
      (cell) => cell.trim(),
    ),
  );

  const width = rows[0].length;

  if (
    width < 2 ||
    rows.some((row) => row.length !== width) ||
    !rows[1].every((cell) => /^:?-{3,}:?$/.test(cell))
  ) {
    return false;
  }

  if (rows[0].some((cell) => /\{\{gap:/.test(cell))) {
    return false;
  }

  const allMarkers =
    content.match(/\{\{gap:[1-9]\d*\}\}/g) ?? [];

  const bodyMarkers =
    lines.slice(2).join("\n")
      .match(/\{\{gap:[1-9]\d*\}\}/g) ?? [];

  return allMarkers.length > 0 &&
    allMarkers.length === bodyMarkers.length;
}

/**
 * Accept a duplicated note prompt only when it matches
 * the exact line containing its corresponding GAP.
 *
 * Preserve meaningful standalone question instructions.
 * Presentation only: never modify stored content.
 */
function matchesDuplicatedNotePrompt(
  content: string,
  number: number,
  prompt: string,
): boolean {
  const marker = "{{gap:" + number + "}}";

  const normalize = (value: string) =>
    value
      .trim()
      .replace(/^(?:[-*]|\u2022)\s+/, "")
      .replace(/\s+/g, " ")
      .replace(/\.$/, "")
      .toLowerCase();

  if ((prompt.match(/_{3,}/g) ?? []).length !== 1) {
    return false;
  }

  const expected = normalize(
    prompt.replace(/_{3,}/g, marker),
  );

  const lines = content.split(/\r?\n/).filter(
    (line) => line.includes(marker),
  );

  if (lines.length !== 1) {
    return false;
  }

  return normalize(lines[0]) === expected;
}

function matchesDuplicatedCompletionPrompt(
  content: string,
  number: number,
  prompt: string,
): boolean {
  if ((prompt.match(/_{3,}/g) ?? []).length !== 1) {
    return false;
  }

  const marker = "{{gap:" + number + "}}";
  if (!content.includes(marker)) return false;

  const rendered = content.replace(
    /\{\{gap:([1-9]\d*)\}\}/g,
    (_, n: string) =>
      Number(n) === number ? "______" : "…",
  );

  const normalize = (value: string) =>
    value.trim().replace(/\s+/g, " ").toLowerCase();

  return normalize(rendered).includes(normalize(prompt));
}
function matchInlineQuestions<T extends GapQuestion>(
  group: InlineGroup<T>,
  accepts: (question: T) => boolean,
): Map<number, T> | null {
  const content = group.content
    ? normalizeGapContent(group.content)
    : group.content;

  if (!content || !group.questions.length || group.image) {
    return null;
  }

  if (
    content.includes("`") ||
    /\]\(/.test(content) ||
    (
      group.questions.every(
        (question) =>
          question.type === "TABLE_COMPLETION" &&
          question.answer_format === "TEXT",
      )
        ? (/^\s*\|?\s*:?-{3,}/m.test(content) ? !isSafeInlineTable(content) : !/^\s*#{1,6}\s+\S/m.test(content))
        : /^\s*\|?\s*:?-{3,}/m.test(content)
    )
  ) {
    return null;
  }

  const markers = Array.from(
    content.matchAll(/\{\{gap:([1-9]\d*)\}\}/g),
    (match) => Number(match[1]),
  );

  const remaining = content.replace(
    /\{\{gap:([1-9]\d*)\}\}/g,
    "",
  );

  if (
    /\{\{\s*gap\b/i.test(remaining) ||
    /\[\d+\s*:\s*_/.test(remaining)
  ) {
    return null;
  }

  if (
    markers.length !== group.questions.length ||
    new Set(markers).size !== markers.length
  ) {
    return null;
  }

  const result = new Map<number, T>();

  for (const [index, question] of group.questions.entries()) {
    if (!accepts(question) || question.numbers.length !== 1) {
      return null;
    }

    const number = question.numbers[0];

    if (
      typeof number !== "number" ||
      !Number.isSafeInteger(number) ||
      markers[index] !== number
    ) {
      return null;
    }

    const prompt = (question.content ?? "")
      .trim()
      .replace(/\s+/g, " ")
      .replace(/\.$/, "")
      .toLowerCase();

    const syntheticPrompts = [
      `complete blank ${number} in the text above`,
      `enter the answer for blank ${number}`,
      `choose the answer for blank ${number}`,
    ];

    const duplicatedNotePrompt =
      question.type === "NOTE_COMPLETION" &&
      question.answer_format === "TEXT" &&
      matchesDuplicatedNotePrompt(
        content,
        number,
        question.content ?? "",
      );

    if (
      prompt &&
      !syntheticPrompts.includes(prompt) &&
      !duplicatedNotePrompt &&
       !matchesDuplicatedCompletionPrompt(
         content,
         number,
         question.content ?? "",
       )
    ) {
      return null;
    }

    result.set(number, question);
  }

  return result;
}

export function getInlineTextQuestions<T extends GapQuestion>(
  group: InlineGroup<T>,
): Map<number, T> | null {
  if (group.options?.length) {
    return null;
  }

  return matchInlineQuestions(
    group,
    (question) =>
      question.answer_format === "TEXT" &&
      INLINE_TEXT_TYPES.has(question.type),
  );
}

export type BankQuestion = GapQuestion &
  Pick<StudentQuestion, "options"> & {
    config: Pick<
      StudentQuestion["config"],
      "allow_option_reuse"
    >;
  };

const WORD_BANK_TYPES = new Set<string>([
  "SUMMARY_COMPLETION",
  "SENTENCE_COMPLETION",
  "FLOW_CHART_COMPLETION",
]);

export function getInlineWordBankQuestions<T extends BankQuestion>(
  group: InlineGroup<T>,
): Map<number, T> | null {
  const options = group.options;
  const first = group.questions[0];

  if (!options?.length || !first) {
    return null;
  }

  const optionMap = new Map(
    options.map((option) => [option.key, option.text]),
  );

  if (optionMap.size !== options.length) {
    return null;
  }

  return matchInlineQuestions(group, (question) => {
    if (
      question.answer_format !== "CHOICE" ||
      !WORD_BANK_TYPES.has(question.type) ||
      question.type !== first.type ||
      question.config.allow_option_reuse !==
        first.config.allow_option_reuse ||
      question.options?.length !== options.length
    ) {
      return false;
    }

    const questionKeys = new Set(
      question.options.map((option) => option.key),
    );

    return (
      questionKeys.size === options.length &&
      question.options.every(
        (option) =>
          optionMap.get(option.key) === option.text,
      )
    );
  });
}

/**
 * Repair display-only line breaks in extracted notes.
 * Never modifies the stored question group content.
 */
export function formatInlineNotes(content: string): string {
  const lines: string[] = [];

  const isBullet = (line: string) =>
    /^(?:•|[-*])\s+/.test(line);

  const endsWithGap = (line: string) =>
    /\{\{gap:[1-9]\d*\}\}$/.test(line);

  for (const raw of content.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    const last = lines.length - 1;
    const previous = lines[last] ?? "";

    // Join an isolated bullet to its own text.
    if (
      previous === "•" &&
      line &&
      line !== "•" &&
      !isBullet(line)
    ) {
      lines[last] = "• " + line;
      continue;
    }

    // Keep a standalone GAP with its bullet item.
    if (
      isBullet(previous) &&
      /^\{\{gap:[1-9]\d*\}\}$/.test(line)
    ) {
      lines[last] = previous + " " + line;
      continue;
    }

    // Join obvious sentence continuations after a GAP.
    if (
      isBullet(previous) &&
      endsWithGap(previous) &&
      /^[a-z]/.test(line)
    ) {
      lines[last] = previous + " " + line;
      continue;
    }

    // Preserve punctuation instead of putting it on its own line.
    if (
      isBullet(previous) &&
      endsWithGap(previous) &&
      /^[.,;:!?]+$/.test(line)
    ) {
      lines[last] = previous + line;
      continue;
    }

    lines.push(line);
  }

  const output: string[] = [];
  let previousBullet = false;

  for (const line of lines) {
    const bullet = isBullet(line);

    if (
      output.length > 0 &&
      line &&
      output[output.length - 1] !== "" &&
      bullet !== previousBullet
    ) {
      output.push("");
    }

    output.push(
      bullet
        ? line.replace(/^(?:•|[-*])\s+/, "- ")
        : line,
    );

    previousBullet = bullet;
  }

  return output.join("\n");
}

/**
 * Normalize obvious line wrapping in extracted flow-chart text.
 * Do not infer boxes, arrows or missing content.
 */
export function formatInlineFlowChart(content: string): string {
  const lines: string[] = [];

  for (const raw of content.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    const last = lines.length - 1;
    const previous = lines[last] ?? "";

    const gapOnly = /^\{\{gap:[1-9]\d*\}\}$/.test(line);

    const previousEndsWithGap =
      /\{\{gap:[1-9]\d*\}\}$/.test(previous);

    const previousEndsWithConnector =
      /\b(?:and|or|for|of|to|with|the|a|an|some)$/i.test(previous);

    const continuation = /^[a-z]/.test(line);

    const standaloneGap =
      gapOnly && !/[.!?:;]$/.test(previous);

    if (
      previous &&
      line &&
      (
        standaloneGap ||
        (
          continuation &&
          (
            previousEndsWithGap ||
            previousEndsWithConnector
          )
        )
      )
    ) {
      lines[last] = previous + " " + line;
      continue;
    }

    lines.push(line);
  }

  return lines.join("\n");
}


/**
 * Presentation only.
 * Restore explicit paragraph labels without guessing
 * missing paragraph boundaries.
 */
export function formatPassageContent(
  content: string | null,
  title: string | null,
): string | null {
  if (!content) return content;

  const lines = content
    .replace(/\r\n/g, "\n")
    .trim()
    .split("\n");

  if (
    title?.trim() &&
    lines[0]?.trim() === title.trim()
  ) {
    lines.shift();
  }

  const body = lines.join("\n").trim();

  const labels = lines.flatMap((line, index) => {
    const match = line.trim().match(
      /^([A-Z])(?:[.)])?(?:\s+(.*))?$/,
    );

    return match
      ? [{
          index,
          letter: match[1],
          text: match[2] ?? "",
        }]
      : [];
  });

  const sequential =
    labels.length >= 2 &&
    labels.every(
      (label, index) =>
        label.letter === String.fromCharCode(65 + index),
    );

  if (!sequential) return body;

  const output = [...lines];

  for (const label of labels) {
    output[label.index] =
      "\n**" + label.letter + "** " + label.text;
  }

  return output.join("\n").trim();
}


const MATCHING_BANK_TYPES = new Set<string>([
  "MATCHING_INFORMATION",
  "MATCHING_FEATURES",
  "MATCHING_HEADINGS",
  "MATCHING_SENTENCE_ENDINGS",
]);

export function getMatchingBankQuestions<T extends BankQuestion>(
  group: InlineGroup<T>,
): Map<number, T> | null {
  const options = group.options;
  const first = group.questions[0];

  if (
    !options?.length ||
    !first ||
    group.image ||
    !MATCHING_BANK_TYPES.has(first.type)
  ) {
    return null;
  }

  if (
    group.content &&
    (
      /\{\{\s*gap\b/i.test(group.content) ||
      /\[\d+\s*:\s*_/.test(group.content)
    )
  ) {
    return null;
  }

  const optionMap = new Map(
    options.map((option) => [option.key, option.text]),
  );

  if (optionMap.size !== options.length) {
    return null;
  }

  const result = new Map<number, T>();

  for (const question of group.questions) {
    if (
      question.type !== first.type ||
      question.answer_format !== "CHOICE" ||
      question.numbers.length !== 1 ||
      !question.content?.trim() ||
      question.config.allow_option_reuse !==
        first.config.allow_option_reuse ||
      question.options?.length !== options.length
    ) {
      return null;
    }

    const number = question.numbers[0];

    if (
      typeof number !== "number" ||
      !Number.isSafeInteger(number) ||
      number < 1 ||
      result.has(number)
    ) {
      return null;
    }

    const keys = new Set(
      question.options.map((option) => option.key),
    );

    if (
      keys.size !== options.length ||
      !question.options.every(
        (option) =>
          optionMap.get(option.key) === option.text,
      )
    ) {
      return null;
    }

    result.set(number, question);
  }

  return result;
}


/**
 * Presentation only.
 * Repair clear line continuations and retain explicit
 * list structure without modifying stored content.
 */
export function formatReadingNotes(content: string): string {
  const lines: string[] = [];
  let parentBullet = false;
  let joinedGap = false;

  const endsWithGap = (line: string) =>
    /\{\{gap:[1-9]\d*\}\}$/.test(line);

  const gapOnly = (line: string) =>
    /^\{\{gap:[1-9]\d*\}\}$/.test(line);

  for (const raw of content.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();

    if (!line) {
      if (lines.at(-1) !== "") {
        lines.push("");
      }

      parentBullet = false;
      joinedGap = false;
      continue;
    }

    const marker = raw.trimEnd().match(
      /^([ \t]*)([\u2022*\u2013\u2014-])(?:[ \t]+(.*))?$/,
    );

    if (marker) {
      const nested =
        parentBullet &&
        (
          marker[1].length >= 2 ||
          marker[2] === "\u2013" ||
          marker[2] === "\u2014"
        );

      lines.push(
        (nested ? "  - " : "- ") +
          (marker[3] ?? "").trim(),
      );

      parentBullet = true;
      joinedGap = false;
      continue;
    }

    const last = lines.length - 1;
    const previous = lines[last] ?? "";

    // Attach text to an isolated bullet marker.
    if (/^ *- $/.test(previous)) {
      lines[last] = previous + line;
      joinedGap = false;
      continue;
    }

    // Keep a standalone GAP with its preceding phrase.
    if (parentBullet && previous && gapOnly(line)) {
      lines[last] = previous + " " + line;
      joinedGap = false;
      continue;
    }

    // Keep punctuation on the preceding line.
    if (previous && /^[.,;:!?]+$/.test(line)) {
      lines[last] = previous.trimEnd() + line;
      continue;
    }

    // Rejoin obvious continuation immediately after a GAP.
    if (
      previous &&
      endsWithGap(previous) &&
      /^[a-z]/.test(line)
    ) {
      lines[last] = previous + " " + line;
      joinedGap = true;
      continue;
    }

    // Keep short wrapped fragments with the same sentence.
    if (
      parentBullet &&
      joinedGap &&
      previous &&
      /^[a-z]/.test(line) &&
      (
        /^[a-z]+[.,;:!?]?$/.test(line) ||
        /^(?:and|or|such as|which|who|were|was|that|in|of|for|with)\b/i.test(line)
      )
    ) {
      lines[last] = previous + " " + line;
      continue;
    }

    // Retain unmarked subordinate text as a separate line.
    // Do not invent an additional bullet marker.
    if (parentBullet && /^[a-z]/.test(line)) {
      lines.push("  " + line);
    } else {
      if (previous && parentBullet) {
        lines.push("");
      }

      lines.push(line);
      parentBullet = false;
    }

    joinedGap = false;
  }

  return lines.join("\n").trimEnd();
}
