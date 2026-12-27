import { describe, expect, it } from "vitest";

import {
  formatInlineNotes,
  normalizeGapContent,
  formatPassageContent,
  formatBooleanInstruction,
  formatInlineFlowChart,
  getInlineTextQuestions,
  getInlineWordBankQuestions,
  getMatchingBankQuestions,
  formatReadingNotes,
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

  it("supports enter-answer completion prompts", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        questions: [
          question(8, {
            type: "SUMMARY_COMPLETION",
            content: "Enter the answer for blank 8.",
          }),
          question(9, {
            type: "SUMMARY_COMPLETION",
            content: "Enter the answer for blank 9.",
          }),
        ],
      })?.size,
    ).toBe(2);
  });

  it("normalizes synthetic prompt case and whitespace", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        questions: [
          question(8, {
            content: "  ENTER   THE ANSWER FOR BLANK 8.  ",
          }),
          question(9),
        ],
      })?.size,
    ).toBe(2);
  });

  it("rejects synthetic prompts with incorrect numbers", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        questions: [
          question(8, {
            content: "Enter the answer for blank 9.",
          }),
          question(9),
        ],
      }),
    ).toBeNull();
  });

  it("does not hide additional meaningful instructions", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        questions: [
          question(8, {
            content: "Enter the answer for blank 8. Explain why.",
          }),
          question(9),
        ],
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

  it("supports choose-answer word bank prompts", () => {
    expect(
      Array.from(
        getInlineWordBankQuestions({
          ...bankGroup,
          questions: [
            bankQuestion(14, {
              content: "Choose the answer for blank 14.",
            }),
            bankQuestion(15, {
              content: "Choose the answer for blank 15.",
            }),
          ],
        })?.keys() ?? [],
      ),
    ).toEqual([14, 15]);
  });

  it("rejects word bank prompts with incorrect numbers", () => {
    expect(
      getInlineWordBankQuestions({
        ...bankGroup,
        questions: [
          bankQuestion(14, {
            content: "Choose the answer for blank 15.",
          }),
          bankQuestion(15),
        ],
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


describe("legacy completion compatibility", () => {
  it("normalizes legacy gap markers without losing text", () => {
    expect(
      normalizeGapContent("First [8: ______], then [9: ___]."),
    ).toBe("First {{gap:8}}, then {{gap:9}}.");
  });

  it("preserves canonical gap markers", () => {
    expect(
      normalizeGapContent("First {{gap:8}}."),
    ).toBe("First {{gap:8}}.");
  });

  it("supports legacy TEXT completion content", () => {
    const result = getInlineTextQuestions({
      ...group,
      content: "First [8: ______], then [9: ______].",
      questions: [
        question(8, {
          type: "SUMMARY_COMPLETION",
          content: "Enter the answer for blank 8.",
        }),
        question(9, {
          type: "SUMMARY_COMPLETION",
          content: "Enter the answer for blank 9.",
        }),
      ],
    });

    expect(Array.from(result?.keys() ?? [])).toEqual([8, 9]);
  });

  it("supports legacy Word Bank completion", () => {
    const options = [
      { key: "A", text: "energy" },
      { key: "B", text: "resources" },
      { key: "C", text: "equipment" },
    ];

    const questions: BankQuestion[] = [8, 9].map(
      (number) => ({
        numbers: [number],
        type: "SUMMARY_COMPLETION",
        answer_format: "CHOICE",
        content: "Choose the answer for blank " + number + ".",
        options,
        config: { allow_option_reuse: false },
      }),
    );

    const result = getInlineWordBankQuestions({
      content: "First [8: ______], then [9: ______].",
      image: null,
      options,
      questions,
    });

    expect(Array.from(result?.keys() ?? [])).toEqual([8, 9]);
  });

  it("rejects duplicate legacy and canonical markers", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        content: "[8: ______] {{gap:8}}",
      }),
    ).toBeNull();
  });

  it("rejects reversed legacy marker order", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        content: "[9: ______] [8: ______]",
      }),
    ).toBeNull();
  });

  it("rejects additional malformed legacy markers", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        content: "{{gap:8}} {{gap:9}} [10: __]",
      }),
    ).toBeNull();
  });

  it("does not normalize ordinary numeric references", () => {
    expect(
      normalizeGapContent("See [22: reference]."),
    ).toBe("See [22: reference].");
  });
});

describe("boolean instruction formatting", () => {
  it("pairs separated TFNG labels and definitions", () => {
    expect(
      formatBooleanInstruction(
        "Instructions\nTRUE\nFALSE\nNOT GIVEN\n" +
        "if the statement agrees\n" +
        "if the statement contradicts\n" +
        "if there is no information",
      ),
    ).toBe(
      "Instructions\n\n" +
      "**TRUE** - if the statement agrees\n" +
      "**FALSE** - if the statement contradicts\n" +
      "**NOT GIVEN** - if there is no information",
    );
  });

  it("compacts alternating YNNG labels and definitions", () => {
    const instruction =
      "YES\nif the writer agrees\n" +
      "NO\nif the writer disagrees\n" +
      "NOT GIVEN\nif there is no information";

    expect(
      formatBooleanInstruction(instruction),
    ).toBe(
      "**YES** - if the writer agrees\n" +
      "**NO** - if the writer disagrees\n" +
      "**NOT GIVEN** - if there is no information",
    );
  });

  it("compacts alternating TFNG instructions", () => {
    expect(
      formatBooleanInstruction(
        "Questions 6-13\n" +
        "TRUE\nif the statement agrees\n" +
        "FALSE\nif the statement contradicts\n" +
        "NOT GIVEN\nif there is no information",
      ),
    ).toBe(
      "Questions 6-13\n\n" +
      "**TRUE** - if the statement agrees\n" +
      "**FALSE** - if the statement contradicts\n" +
      "**NOT GIVEN** - if there is no information",
    );
  });

  it("preserves instructions already formatted on one line", () => {
    const instruction =
      "**YES** - if the writer agrees\n" +
      "**NO** - if the writer disagrees\n" +
      "**NOT GIVEN** - if there is no information";

    expect(
      formatBooleanInstruction(instruction),
    ).toBe(instruction);
  });

  it("preserves unexpected boolean instruction structures", () => {
    const instruction =
      "YES\nChoose carefully\n" +
      "NO\nif the writer disagrees\n" +
      "NOT GIVEN\nif there is no information";

    expect(
      formatBooleanInstruction(instruction),
    ).toBe(instruction);
  });

  it("preserves surrounding instructions", () => {
    expect(
      formatBooleanInstruction(
        "Questions 36-39\n" +
        "YES\nif the writer agrees\n" +
        "NO\nif the writer disagrees\n" +
        "NOT GIVEN\nif there is no information\n" +
        "Write your answers.",
      ),
    ).toBe(
      "Questions 36-39\n\n" +
      "**YES** - if the writer agrees\n" +
      "**NO** - if the writer disagrees\n" +
      "**NOT GIVEN** - if there is no information\n" +
      "Write your answers.",
    );
  });

  it("preserves unrelated instructions", () => {
    const instruction = "Choose ONE WORD ONLY.";
    expect(
      formatBooleanInstruction(instruction),
    ).toBe(instruction);
  });
});


describe("table completion rendering", () => {
  const tableQuestions = [
    question(8, {
      type: "TABLE_COMPLETION",
      content: "Enter the answer for blank 8.",
    }),
    question(9, {
      type: "TABLE_COMPLETION",
      content: "Enter the answer for blank 9.",
    }),
  ];

  it("supports legacy GAPs in table body cells", () => {
    const result = getInlineTextQuestions({
      ...group,
      questions: tableQuestions,
      content:
        "Research findings\n\n" +
        "| Subject | Finding | Comment |\n" +
        "| --- | --- | --- |\n" +
        "| [8: ______] | Example | |\n" +
        "| Example | [9: ______] | Comment |",
    });

    expect(Array.from(result?.keys() ?? [])).toEqual([8, 9]);
  });

  it("rejects malformed table rows", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        questions: tableQuestions,
        content:
          "| Subject | Finding |\n" +
          "| --- | --- |\n" +
          "| {{gap:8}} |\n" +
          "| Example | {{gap:9}} |",
      }),
    ).toBeNull();
  });

  it("rejects GAPs inside table headings", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        questions: tableQuestions,
        content:
          "| {{gap:8}} | Finding |\n" +
          "| --- | --- |\n" +
          "| Example | {{gap:9}} |",
      }),
    ).toBeNull();
  });

  it("rejects non-table content for table questions", () => {
    expect(
      getInlineTextQuestions({
        ...group,
        questions: tableQuestions,
        content: "{{gap:8}} and {{gap:9}}",
      }),
    ).toBeNull();
  });
});

describe("passage content formatting", () => {
  it("removes a duplicated title", () => {
    expect(
      formatPassageContent(
        "My title \nFirst sentence.\nSecond sentence.",
        "My title",
      ),
    ).toBe("First sentence.\nSecond sentence.");
  });

  it("restores explicit paragraph labels", () => {
    expect(
      formatPassageContent(
        "My title\nIntroduction.\nA \nFirst paragraph.\nB Second paragraph.",
        "My title",
      ),
    ).toBe(
      "Introduction.\n\n**A** \nFirst paragraph.\n\n**B** Second paragraph.",
    );
  });

  it("preserves existing paragraph formatting", () => {
    const text = "**A** First.\n\n**B** Second.";

    expect(
      formatPassageContent(text, "Different title"),
    ).toBe(text);
  });

  it("does not guess unlabelled paragraph boundaries", () => {
    const text = "First sentence.\nSecond sentence.";

    expect(
      formatPassageContent(text, null),
    ).toBe(text);
  });
});


describe("desktop matching bank", () => {
  const options = [
    { key: "A", text: "First option" },
    { key: "B", text: "Second option" },
  ];

  function matchingQuestion(
    number: number,
    extra: Partial<BankQuestion> = {},
  ): BankQuestion {
    return {
      numbers: [number],
      type: "MATCHING_INFORMATION",
      answer_format: "CHOICE",
      content: "Statement " + number,
      options,
      config: { allow_option_reuse: true },
      ...extra,
    };
  }

  const matchingGroup = {
    content: null,
    image: null,
    options,
    questions: [
      matchingQuestion(14),
      matchingQuestion(15),
    ],
  };

  for (const type of [
    "MATCHING_INFORMATION",
    "MATCHING_FEATURES",
    "MATCHING_HEADINGS",
    "MATCHING_SENTENCE_ENDINGS",
  ] as const) {
    for (const reuse of [true, false]) {
      it("supports " + type + " reuse=" + reuse, () => {
        const result = getMatchingBankQuestions({
          ...matchingGroup,
          questions: [14, 15].map(
            (number) => matchingQuestion(number, {
              type,
              config: { allow_option_reuse: reuse },
            }),
          ),
        });

        expect(Array.from(result?.keys() ?? []))
          .toEqual([14, 15]);
      });
    }
  }

  it("rejects inconsistent options", () => {
    expect(
      getMatchingBankQuestions({
        ...matchingGroup,
        questions: [
          matchingQuestion(14),
          matchingQuestion(15, { options: [] }),
        ],
      }),
    ).toBeNull();
  });

  it("rejects inconsistent reuse rules", () => {
    expect(
      getMatchingBankQuestions({
        ...matchingGroup,
        questions: [
          matchingQuestion(14),
          matchingQuestion(15, {
            config: { allow_option_reuse: false },
          }),
        ],
      }),
    ).toBeNull();
  });

  it("rejects repeated question numbers", () => {
    expect(
      getMatchingBankQuestions({
        ...matchingGroup,
        questions: [
          matchingQuestion(14),
          matchingQuestion(14),
        ],
      }),
    ).toBeNull();
  });

  it("preserves structured gap groups", () => {
    expect(
      getMatchingBankQuestions({
        ...matchingGroup,
        content: "Text {{gap:14}}",
      }),
    ).toBeNull();
  });
});

describe("reading note line repair", () => {
  it("joins wrapped fragments after a gap", () => {
    expect(
      formatReadingNotes(
        "\u2022\n" +
        "their grandfather's wealth came from {{gap:1}}\n" +
        "and transportation\n" +
        "businesses",
      ),
    ).toBe(
      "- their grandfather's wealth came from {{gap:1}} and transportation businesses",
    );
  });

  it("keeps unmarked subordinate lines separate", () => {
    expect(
      formatReadingNotes(
        "\u2022 Large nose that\n" +
        "keep {{gap:1}}\nout\n" +
        "lower the temperature of its {{gap:2}}\nin summer\n" +
        "warm the air entering its lungs",
      ),
    ).toBe(
      "- Large nose that\n" +
      "  keep {{gap:1}} out\n" +
      "  lower the temperature of its {{gap:2}} in summer\n" +
      "  warm the air entering its lungs",
    );
  });

  it("attaches detached punctuation", () => {
    expect(
      formatReadingNotes(
        "\u2022 Main item\n" +
        "reduction in the size of {{gap:5}}\n.",
      ),
    ).toBe(
      "- Main item\n  reduction in the size of {{gap:5}}.",
    );
  });

  it("preserves explicit child bullets", () => {
    expect(
      formatReadingNotes(
        "- Parent item\n  - Child item {{gap:1}}",
      ),
    ).toBe(
      "- Parent item\n  - Child item {{gap:1}}",
    );
  });

  it("preserves gap order", () => {
    const source =
      "\u2022\nFirst {{gap:1}}\nphrase\n" +
      "\u2022\nSecond {{gap:2}}\nphrase\n" +
      "\u2022\nThird\n{{gap:3}}";

    const markers = (text: string) =>
      text.match(/\{\{gap:\d+\}\}/g);

    expect(markers(formatReadingNotes(source)))
      .toEqual(markers(source));
  });

  it("does not merge across a blank line", () => {
    const source =
      "- First {{gap:1}}\n\nnext paragraph";

    expect(formatReadingNotes(source)).toBe(source);
  });
});

describe("duplicated note prompt compatibility", () => {
  const notes = {
    content:
      "### Holiday advice\n\n" +
      "- Choose {{gap:1}} holidays in summer\n" +
      "- Need to be quite {{gap:2}}",
    image: null,
    options: null,
    questions: [
      question(1, {
        content: "Choose ______ holidays in summer",
      }),
      question(2, {
        content: "Need to be quite ______",
      }),
    ],
  };

  it("accepts exact duplicated note prompts", () => {
    const result = getInlineTextQuestions(notes);

    expect(Array.from(result?.keys() ?? []))
      .toEqual([1, 2]);

    expect(result?.get(1)).toBe(notes.questions[0]);
    expect(result?.get(2)).toBe(notes.questions[1]);
  });

  it("preserves the original question content", () => {
    getInlineTextQuestions(notes);

    expect(notes.questions[0].content)
      .toBe("Choose ______ holidays in summer");
  });

  it("rejects prompts belonging to another GAP", () => {
    expect(
      getInlineTextQuestions({
        ...notes,
        questions: [
          question(1, {
            content: "Need to be quite ______",
          }),
          notes.questions[1],
        ],
      }),
    ).toBeNull();
  });

  it("rejects additional meaningful instructions", () => {
    expect(
      getInlineTextQuestions({
        ...notes,
        questions: [
          question(1, {
            content:
              "Choose ______ holidays in summer. Explain why.",
          }),
          notes.questions[1],
        ],
      }),
    ).toBeNull();
  });

  it("rejects prompts with multiple blank placeholders", () => {
    expect(
      getInlineTextQuestions({
        ...notes,
        questions: [
          question(1, {
            content: "Choose ______ holidays in ______",
          }),
          notes.questions[1],
        ],
      }),
    ).toBeNull();
  });

  it("supports punctuation and whitespace normalization", () => {
    expect(
      getInlineTextQuestions({
        ...notes,
        questions: [
          question(1, {
            content: "  CHOOSE   ______ holidays in summer. ",
          }),
          notes.questions[1],
        ],
      })?.size,
    ).toBe(2);
  });

  it("keeps unsupported question types unchanged", () => {
    expect(
      getInlineTextQuestions({
        ...notes,
        questions: [
          question(1, {
            type: "SHORT_ANSWER",
            content: "Choose ______ holidays in summer",
          }),
          notes.questions[1],
        ],
      }),
    ).toBeNull();
  });
});
