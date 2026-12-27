import { describe, expect, it } from "vitest";
import {
  reviewCorrectKeys,
  reviewValue,
  reviewVerdict,
  type ReviewContext,
  type ReviewEntry
} from "./review-model";

function entry(patch: Partial<ReviewEntry> = {}): ReviewEntry {
  return {
    question_id: "q1",
    numbers: [1, 2],
    type: "MULTIPLE_CHOICE",
    marks: 2,
    your_answer: { choices: ["A"] },
    score: 1,
    is_correct: false,
    correct_answer: { choices: ["A", "C"] },
    explanation: "Why C is correct",
    ...patch
  };
}

function context(
  row: ReviewEntry,
  visible: boolean
): ReviewContext {
  return {
    visible,
    entries: new Map([["q1", row]])
  };
}

describe("review snapshot helpers", () => {
  it("hides grading status when answers are not visible", () => {
    const row = entry();

    expect(reviewVerdict(context(row, true), "q1").label)
      .toBe("Đúng một phần");

    expect(reviewVerdict(context(row, false), "q1").label)
      .toBe("Đã trả lời");
  });

  it("distinguishes blank, wrong and correct answers", () => {
    expect(
      reviewVerdict(
        context(entry({ your_answer: null, score: 0 }), true),
        "q1"
      ).label
    ).toBe("Bỏ trống");

    expect(
      reviewVerdict(context(entry({ score: 0 }), true), "q1").label
    ).toBe("Sai");

    expect(
      reviewVerdict(context(entry({ score: 2 }), true), "q1").label
    ).toBe("Đúng");
  });

  it("rejects invalid answer shapes", () => {
    expect(
      reviewValue(entry({ your_answer: { choices: ["A", "C"] } }))
    ).toEqual({ choices: ["A", "C"] });

    expect(
      reviewValue(entry({ your_answer: { choices: ["A", 2] } }))
    ).toBeNull();
  });

  it("does not infer choice keys from text answer keys", () => {
    expect(
      reviewCorrectKeys(
        entry({ correct_answer: { accepted: ["word"] } })
      )
    ).toEqual([]);

    expect(reviewCorrectKeys(entry())).toEqual(["A", "C"]);
  });
});
