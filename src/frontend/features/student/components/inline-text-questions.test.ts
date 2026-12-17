import { describe, expect, it } from "vitest";

import {
  formatInlineNotes,
  formatInlineFlowChart,
  getInlineTextQuestions,
  getInlineWordBankQuestions,
  type BankQuestion,
  type GapQuestion,
} from "./inline-text-questions";

function question(
  number: number,
  extra: Partial<GapQuestion> = {},
): GapQuestion {
  return {
    numbers: [number],
    type: "NOTE_COMPLETION",
    answer_format: "TEXT",
    content: `Complete blank ${number} in the text above.`,
    ...extra,
  };
}

const group = {
  content: "First {{gap:8}}, then {{gap:9}}.",
  image: null,
  options: null,
  questions: [question(8), question(9)],
};

describe("getInlineTextQuestions", () => {
  it("matches GAP numbers to questions", () => {
    const result = getInlineTextQuestions(group);

    expect(Array.from(result?.keys() ?? [])).toEqual([8, 9]);
    expect(result?.get(8)).toBe(group.questions[0]);
    expect(result?.get(9)).toBe(group.questions[1]);
  });

  it("rejects missing markers", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        content: "Only {{gap:8}}.",
      }),
    ).toBeNull();
  });

  it("rejects duplicate markers", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        content: "{{gap:8}} and {{gap:8}}",
      }),
    ).toBeNull();
  });

  it("rejects incorrect numbering", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        content: "{{gap:8}} and {{gap:10}}",
      }),
    ).toBeNull();
  });

  it("rejects incorrect order", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        content: "{{gap:9}} and {{gap:8}}",
      }),
    ).toBeNull();
  });

  it("rejects malformed markers", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        content: "{{gap:8}} {{gap:9}} {{gap:x}}",
      }),
    ).toBeNull();
  });

  it("keeps meaningful question prompts", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        questions: [
          question(8, { content: "What did they discover?" }),
          question(9),
        ],
      }),
    ).toBeNull();
  });

  it("does not treat choice questions as text gaps", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        questions: [
          question(8, { answer_format: "CHOICE" }),
          question(9),
        ],
      }),
    ).toBeNull();
  });

  it("keeps structured tables on the existing renderer", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        content:
          "| First | Second |\n" +
          "| --- | --- |\n" +
          "| {{gap:8}} | {{gap:9}} |",
      }),
    ).toBeNull();
  });

  it("keeps word bank groups on the existing renderer", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        options: [{ key: "A", text: "example" }],
      }),
    ).toBeNull();
  });

  it("supports questions without separate prompts", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        questions: [
          question(8, { content: "" }),
          question(9, { content: "" }),
        ],
      })?.size,
    ).toBe(2);
  });

  it("rejects unsupported question types", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        questions: [
          question(8, { type: "SHORT_ANSWER" }),
          question(9),
        ],
      }),
    ).toBeNull();
  });
});

describe("formatInlineNotes", () => {
  it("joins isolated bullets and GAP continuations", () => {
    expect(
      formatInlineNotes(
        "Benefits\n•\nSpend {{gap:11}}\ncollecting fuel",
      ),
    ).toBe(
      "Benefits\n\n- Spend {{gap:11}} collecting fuel",
    );
  });

  it("keeps separate headings and bullet groups", () => {
    expect(
      formatInlineNotes(
        "Benefits\n•\nFirst item\nDrawbacks\n•\nSecond item",
      ),
    ).toBe(
      "Benefits\n\n- First item\n\nDrawbacks\n\n- Second item",
    );
  });

  it("preserves punctuation after a GAP", () => {
    expect(
      formatInlineNotes("•\nBring in {{gap:12}}\n.."),
    ).toBe("- Bring in {{gap:12}}..");
  });

  it("does not merge ordinary headings", () => {
    expect(
      formatInlineNotes("Main title\nSubtitle"),
    ).toBe("Main title\nSubtitle");
  });
});

describe("formatInlineFlowChart", () => {
  it("joins isolated gaps and their continuations", () => {
    expect(
      formatInlineFlowChart(
        "First place some\n{{gap:8}}\ninto a digester",
      ),
    ).toBe(
      "First place some {{gap:8}} into a digester",
    );
  });

  it("joins obvious wrapped phrases", () => {
    expect(
      formatInlineFlowChart(
        "Capture the gas and\nuse {{gap:10}}\nto transport it",
      ),
    ).toBe(
      "Capture the gas and use {{gap:10}} to transport it",
    );
  });

  it("preserves separate headings and steps", () => {
    expect(
      formatInlineFlowChart(
        "Main title\nFirst step {{gap:8}}\nNext step",
      ),
    ).toBe(
      "Main title\nFirst step {{gap:8}}\nNext step",
    );
  });

  it("does not join across paragraph breaks", () => {
    expect(
      formatInlineFlowChart(
        "First step {{gap:8}}\n\nnext paragraph",
      ),
    ).toBe(
      "First step {{gap:8}}\n\nnext paragraph",
    );
  });
});

describe("getInlineWordBankQuestions", () => {
  const options = [
    { key: "A", text: "energy" },
    { key: "B", text: "resources" },
    { key: "C", text: "equipment" },
  ];

  function bankQuestion(
    number: number,
    extra: Partial<BankQuestion> = {},
  ): BankQuestion {
    return {
      numbers: [number],
      type: "SUMMARY_COMPLETION",
      answer_format: "CHOICE",
      content: `Complete blank ${number} in the text above.`,
      options,
      config: { allow_option_reuse: false },
      ...extra,
    };
  }

  const bankGroup = {
    content: "Save {{gap:14}} and {{gap:15}}.",
    image: null,
    options,
    questions: [
      bankQuestion(14),
      bankQuestion(15),
    ],
  };

  it("maps shared options to inline choice gaps", () => {
    expect(
      Array.from(
        getInlineWordBankQuestions(bankGroup)?.keys() ?? [],
      ),
    ).toEqual([14, 15]);
  });

  it("keeps TEXT and Word Bank classification separate", () => {
    expect(
      getInlineTextQuestions(bankGroup),
    ).toBeNull();
  });

  it("rejects missing shared options", () => {
    expect(
      getInlineWordBankQuestions({
        ...bankGroup,
        options: null,
      }),
    ).toBeNull();
  });

  it("rejects non-matching question options", () => {
    expect(
      getInlineWordBankQuestions({
        ...bankGroup,
        questions: [
          bankQuestion(14, { options: [] }),
          bankQuestion(15),
        ],
      }),
    ).toBeNull();
  });

  it("rejects duplicated gap numbers", () => {
    expect(
      getInlineWordBankQuestions({
        ...bankGroup,
        content: "{{gap:14}} {{gap:14}}",
      }),
    ).toBeNull();
  });

  it("does not hide meaningful question prompts", () => {
    expect(
      getInlineWordBankQuestions({
        ...bankGroup,
        questions: [
          bankQuestion(14, { content: "Choose an answer." }),
          bankQuestion(15),
        ],
      }),
    ).toBeNull();
  });

  it("supports groups allowing option reuse", () => {
    expect(
      getInlineWordBankQuestions({
        ...bankGroup,
        questions: [
          bankQuestion(14, {
            config: { allow_option_reuse: true },
          }),
          bankQuestion(15, {
            config: { allow_option_reuse: true },
          }),
        ],
      })?.size,
    ).toBe(2);
  });

  it("keeps mixed reuse rules on the fallback renderer", () => {
    expect(
      getInlineWordBankQuestions({
        ...bankGroup,
        questions: [
          bankQuestion(14),
          bankQuestion(15, {
            config: { allow_option_reuse: true },
          }),
        ],
      }),
    ).toBeNull();
  });

  it("keeps matching questions on the existing renderer", () => {
    expect(
      getInlineWordBankQuestions({
        ...bankGroup,
        questions: [
          bankQuestion(14, { type: "MATCHING_HEADINGS" }),
          bankQuestion(15, { type: "MATCHING_HEADINGS" }),
        ],
      }),
    ).toBeNull();
  });
});
