"use client";

import { answerLabel } from "../format";
import type { AnswerValue } from "../types";
import { Markdown } from "./markdown";
import {
  reviewTone,
  reviewVerdict,
  type ReviewContext
} from "./review-model";

export function ReviewInlineStatus({
  review,
  questionId,
  value,
  displayValue
}: {
  review: ReviewContext;
  questionId: string;
  value: AnswerValue;
  displayValue?: string;
}) {
  const entry = review.entries.get(questionId);
  const verdict = reviewVerdict(review, questionId);

  const submitted = displayValue ?? (
    value ? answerLabel(value) : "—"
  );

  const canReveal =
    review.visible &&
    entry?.correct_answer !== null &&
    entry?.correct_answer !== undefined;

  const showCorrection =
    canReveal && verdict.tone !== "correct";

  const correctColor = "var(--success, var(--primary))";

  const tone =
    verdict.tone === "correct"
      ? correctColor
      : verdict.tone === "incorrect"
        ? "var(--danger)"
        : verdict.tone === "partial"
          ? "var(--warning)"
          : "var(--control-border, var(--border))";

  return (
    <span
      aria-label={verdict.label}
      className={[
        "inline-flex max-w-full flex-wrap items-center",
        "gap-x-[6px] gap-y-1 rounded-[4px]",
        "border border-solid px-2 py-1",
        "bg-[var(--surface)] align-middle",
        "text-[length:var(--question-font-size,15px)]",
        "font-normal leading-[1.5] [overflow-wrap:anywhere]"
      ].join(" ")}
      style={{ borderColor: tone }}
    >
      <span
        className="min-w-0 [overflow-wrap:anywhere]"
        style={{
          color:
            verdict.tone === "incorrect"
              ? "var(--danger)"
              : verdict.tone === "correct"
                ? correctColor
                : "var(--text)",
          textDecoration:
            verdict.tone === "incorrect" && showCorrection
              ? "line-through"
              : undefined
        }}
      >
        {submitted}
      </span>

      {review.visible && verdict.tone === "correct" && (
        <span aria-hidden="true" style={{ color: correctColor }}>
          ✓
        </span>
      )}

      {showCorrection && (
        <>
          <span
            aria-hidden="true"
            className="text-[color:var(--text-muted)]"
          >
            →
          </span>

          <span
            className="min-w-0 font-medium [overflow-wrap:anywhere]"
            style={{ color: correctColor }}
          >
            {answerLabel(entry.correct_answer)}
          </span>
        </>
      )}
    </span>
  );
}

export function ReviewFeedback({
  review,
  questionId,
  compact = false
}: {
  review: ReviewContext;
  questionId: string;
  compact?: boolean;
}) {
  const entry = review.entries.get(questionId);
  const verdict = reviewVerdict(review, questionId);

  const explanation =
    review.visible ? entry?.explanation : null;

  const hasCorrection =
    review.visible &&
    entry?.correct_answer !== null &&
    entry?.correct_answer !== undefined &&
    verdict.tone !== "correct";

  if (compact && !explanation) return null;

  return (
    <div className="mt-2 text-[13px] font-normal leading-[1.6]">
      {!compact && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className={"font-medium " + reviewTone[verdict.tone]}>
            {verdict.label}
          </span>

          {hasCorrection && (
            <span className="text-[color:var(--text)]">
              Đáp án: {answerLabel(entry.correct_answer)}
            </span>
          )}
        </div>
      )}

      {explanation && (
        <details className="mt-1">
          <summary className="min-h-[32px] cursor-pointer py-1 font-medium text-[color:var(--primary)]">
            Xem lời giải
          </summary>

          <div className="mt-1 text-[color:var(--text)]">
            <Markdown text={explanation} workspace />
          </div>
        </details>
      )}
    </div>
  );
}

export function ReviewInlineExplanations({
  review,
  questionIds
}: {
  review: ReviewContext;
  questionIds: string[];
}) {
  if (!review.visible) return null;

  const explained = questionIds
    .map((id) => review.entries.get(id))
    .filter(
      (entry): entry is NonNullable<typeof entry> =>
        Boolean(entry?.explanation)
    );

  if (!explained.length) return null;

  return (
    <div className="mt-4 border-t border-solid border-[color:var(--border)] pt-2">
      {explained.map((entry) => (
        <details
          key={entry.question_id}
          className="py-1 text-[13px] leading-[1.6]"
        >
          <summary className="min-h-[32px] cursor-pointer font-medium text-[color:var(--primary)]">
            Lời giải câu {entry.numbers.join("–")}
          </summary>

          <div className="mt-2 pl-3 text-[color:var(--text)]">
            <Markdown text={entry.explanation ?? ""} workspace />
          </div>
        </details>
      ))}
    </div>
  );
}
