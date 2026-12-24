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
  "FLOW_CHART_COMPLETION",
]);

type InlineGroup<T extends GapQuestion> = Pick<
  StudentSection["question_groups"][number],
  "content" | "image" | "options"
> & {
  questions: readonly T[];
};

function matchInlineQuestions<T extends GapQuestion>(
  group: InlineGroup<T>,
  accepts: (question: T) => boolean,
): Map<number, T> | null {
  const content = group.content;

  if (!content || !group.questions.length || group.image) {
    return null;
  }

  if (
    content.includes("`") ||
    /\]\(|^\s*\|?\s*:?-{3,}/m.test(content)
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

  if (/\{\{\s*gap\b/i.test(remaining)) {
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

    const syntheticPrompt =
      `complete blank ${number} in the text above`;

    if (prompt && prompt !== syntheticPrompt) {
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
