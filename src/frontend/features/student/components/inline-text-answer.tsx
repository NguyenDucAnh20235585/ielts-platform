"use client";

import { withinWordLimit } from "@/shared/grading/word-limit";
import { AppIcon } from "@/frontend/components/ui/icons";
import type { AnswerValue, StudentQuestion } from "../types";
import { ReviewInlineStatus } from "./review-feedback";
import type { ReviewContext } from "./review-model";

type InlineTextAnswerProps = {
  question: StudentQuestion;
  value: AnswerValue | undefined;
  flagged: boolean;
  current: boolean;
  disabled: boolean;
  onChange: (value: AnswerValue) => void;
  onFlag: () => void;
  onFocus: () => void;
  review?: ReviewContext;
};

export function InlineTextAnswer({
  question,
  value,
  flagged,
  current,
  disabled,
  onChange,
  onFlag,
  onFocus,
  review,
}: InlineTextAnswerProps) {
  const number = question.numbers.join("–");

  const text = value && "text" in value
    ? value.text
    : "";

  const limitOk = withinWordLimit(text, {
    maxWords: question.config.max_words,
    allowNumber: question.config.allow_number,
  });

  const errorId = "inline-answer-error-" + question.id;

  if (review) {
    return (
      <span
        id={"question-" + question.id}
        className="inline-flex max-w-full flex-wrap items-center gap-2 align-middle mx-[2px] my-[3px]"
      >
        <strong className="text-[length:var(--question-font-size,15px)]">
          {number}
        </strong>

        <ReviewInlineStatus
          review={review}
          questionId={question.id}
          value={value ?? null}
          displayValue={text || "—"}
        />
      </span>
    );
  }

  return (
    <span
      id={"question-" + question.id}
      className="inline-flex max-w-full flex-wrap items-center gap-[4px] align-middle mx-[2px] my-[2px]"
      onFocus={onFocus}
    >
      <span className="inline-flex max-w-full flex-nowrap items-center gap-[4px] whitespace-nowrap align-baseline">
        <span
          className={[
            "shrink-0 rounded-[3px] px-[3px] py-[2px] font-[600]",
          current
            ? "bg-[var(--secondary)] text-[color:var(--primary)]"
            : "text-[color:var(--text)]",
        ].join(" ")}
      >
        {number}
      </span>

      <input
        aria-label={"Câu " + number}
        aria-invalid={!limitOk}
        aria-describedby={!limitOk ? errorId : undefined}
        value={text} style={{ width: 150 }}
        maxLength={200}
        disabled={disabled}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        className={[
          "min-w-0 max-w-full min-h-[30px] box-border",
          "px-[7px] py-[2px] rounded-[4px]",
          "border border-solid bg-[var(--surface)]",
          "text-[color:var(--text)] [font-size:inherit]",
          "font-[400] leading-[1.5]",
          "focus-visible:outline-2 focus-visible:outline-[var(--primary)]",
          "[@media(max-width:767px)]:min-h-[44px]",
          limitOk
            ? "border-[color:var(--control-border)]"
            : "border-[color:var(--danger)]",
        ].join(" ")}
        onChange={(event) =>
          onChange(
            event.target.value.trim()
              ? { text: event.target.value }
              : null,
          )
        }
      />
      </span>

      <button
        type="button"
        disabled={disabled}
        aria-pressed={flagged}
        aria-label={
          flagged
            ? "Bỏ đánh dấu câu " + number
            : "Đánh dấu xem lại câu " + number
        }
        title={
          flagged
            ? "Bỏ đánh dấu xem lại"
            : "Đánh dấu xem lại"
        }
        className={[
          "inline-flex shrink-0 min-w-[26px] min-h-[30px]",
          "items-center justify-center rounded-[4px]",
          "border-0 bg-transparent",
          "[@media(max-width:767px)]:min-h-[44px]",
          "[@media(max-width:767px)]:min-w-[44px]",
          flagged
            ? "text-[color:var(--primary)]"
            : "text-[color:var(--text-muted)]",
        ].join(" ")}
        onClick={onFlag}
      >
        <AppIcon name="flag" width="14" height="14" />
      </button>

      {!limitOk && (
        <span
          id={errorId}
          role="status"
          className="block w-full text-[12px] font-[500] text-[color:var(--danger)]"
        >
          Vượt giới hạn từ
        </span>
      )}
    </span>
  );
}
