"use client";

import { useState } from "react";
import { AppIcon } from "@/frontend/components/ui/icons";
import type {
  StudentGroup,
  StudentQuestion,
} from "../types";
import type { useAttempt } from "../state/use-attempt";
import { Markdown } from "./markdown";
import { ReviewInlineStatus } from "./review-feedback";
import type { ReviewContext } from "./review-model";
import {
  formatInlineFlowChart,
} from "./inline-text-questions";

const DRAG_TYPE = "application/x-ielts-word-bank";

type Selection =
  | { kind: "option"; key: string }
  | { kind: "gap"; id: string }
  | null;

type Props = {
  group: StudentGroup;
  questions: Map<number, StudentQuestion>;
  attempt: Pick<
    ReturnType<typeof useAttempt>,
    "answers" | "flags" | "changeAnswer" | "toggleFlag"
  >;
  currentQuestionId: string | null;
  disabled: boolean;
  onFocusQuestion: (id: string) => void;
  review?: ReviewContext;
  matching?: boolean;
};

export function InlineWordBank({
  group,
  questions,
  attempt,
  currentQuestionId,
  disabled,
  onFocusQuestion,
  review,
  matching = false,
}: Props) {
  const [selection, setSelection] =
    useState<Selection>(null);

  const options = group.options ?? [];

  const allowReuse =
    group.questions[0]?.config.allow_option_reuse === true;

  const getChoice = (id: string): string => {
    const answer = attempt.answers[id];

    return answer && "choice" in answer
      ? answer.choice
      : "";
  };

  const usedElsewhere = (key: string, id: string) =>
    !allowReuse &&
    group.questions.some(
      (question) =>
        question.id !== id &&
        getChoice(question.id) === key,
    );

  function assign(question: StudentQuestion, key: string) {
    if (
      disabled ||
      !options.some((option) => option.key === key) ||
      usedElsewhere(key, question.id)
    ) {
      return;
    }

    attempt.changeAnswer(question.id, { choice: key });
    onFocusQuestion(question.id);
    setSelection(null);
  }

  function selectOption(key: string) {
    if (disabled) {
      return;
    }

    if (selection?.kind === "gap") {
      const question = group.questions.find(
        (item) => item.id === selection.id,
      );

      if (question) {
        assign(question, key);
      }

      return;
    }

    setSelection(
      selection?.kind === "option" &&
        selection.key === key
        ? null
        : { kind: "option", key },
    );
  }

  const flowChart =
    group.questions[0]?.type === "FLOW_CHART_COMPLETION";

  const content =
    flowChart && group.content
      ? formatInlineFlowChart(group.content)
      : group.content;

  const renderGap = (number: number) => {
          const question = questions.get(number);

          if (!question) {
            return `{{gap:${number}}}`;
          }

          const choice = getChoice(question.id);

          const option = options.find(
            (item) => item.key === choice,
          );

          if (review) {
            return (
              <span
                id={"question-" + question.id}
                className="inline-flex max-w-full flex-wrap items-center gap-2 align-middle mx-[2px] my-[3px]"
              >
                <strong>{number}</strong>

                <ReviewInlineStatus
          review={review}
          questionId={question.id}
          value={attempt.answers[question.id] ?? null}
          displayValue={option?.text ?? (choice || "—")}
        />
              </span>
            );
          }

          const flagged = Boolean(
            attempt.flags[question.id],
          );

          const active =
            selection?.kind === "gap" &&
            selection.id === question.id;

          return (
            <span
              id={"question-" + question.id}
              className="inline-flex max-w-full flex-wrap items-center gap-[4px] align-middle mx-[2px] my-[3px]"
              onFocus={() => onFocusQuestion(question.id)}
            >
              <span
                className={[
                  "shrink-0 rounded-[3px] px-[3px] font-[600]",
                  currentQuestionId === question.id
                    ? "bg-[var(--secondary)] text-[color:var(--primary)]"
                    : "text-[color:var(--text)]",
                ].join(" ")}
              >
                {number}
              </span>

              <button
                type="button"
                disabled={disabled}
                aria-label={
                  "Câu " + number + ": " +
                  (option
                    ? option.key + ". " + option.text
                    : choice || "Chưa trả lời")
                }
                aria-describedby={
                  matching
                    ? "matching-prompt-" + question.id
                    : undefined
                }
                aria-pressed={active}
                className={[
                  matching
                    ? "w-[64px] max-w-full min-h-[34px] whitespace-normal"
                    : "w-max min-w-[120px] max-w-[min(100%,320px)] min-h-[30px] whitespace-normal",
                  "px-[7px] py-[3px] rounded-[4px]",
                  "border border-solid bg-[var(--surface)]",
                  "text-[color:var(--text)] font-[400]",
                  "leading-[1.5] [overflow-wrap:anywhere]",
                  "[@media(max-width:767px)]:min-h-[44px]",
                  active || choice
                    ? "border-[color:var(--primary)]"
                    : "border-[color:var(--control-border)]",
                ].join(" ")}
                onClick={() => {
                  onFocusQuestion(question.id);

                  if (selection?.kind === "option") {
                    assign(question, selection.key);
                  } else {
                    setSelection(
                      active
                        ? null
                        : { kind: "gap", id: question.id },
                    );
                  }
                }}
                onDragOver={(event) => {
                  if (
                    !disabled &&
                    event.dataTransfer.types.includes(DRAG_TYPE)
                  ) {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "copy";
                  }
                }}
                onDrop={(event) => {
                  if (disabled) {
                    return;
                  }

                  event.preventDefault();

                  try {
                    const data = JSON.parse(
                      event.dataTransfer.getData(DRAG_TYPE),
                    );

                    if (
                      data?.groupId === group.id &&
                      typeof data.key === "string"
                    ) {
                      assign(question, data.key);
                    }
                  } catch {
                    // Ignore unrelated or malformed drag data.
                  }
                }}
              >
                {matching
                  ? (choice || "\u00a0")
                  : option?.text ?? (choice || "\u00a0")}
              </button>

              {choice && (
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={"Xóa đáp án câu " + number}
                  className="inline-flex min-w-[26px] min-h-[30px] items-center justify-center text-[color:var(--text-muted)]"
                  onClick={() => {
                    attempt.changeAnswer(question.id, null);
                    setSelection(null);
                  }}
                >
                  <span aria-hidden="true">×</span>
                </button>
              )}

              <button
                type="button"
                disabled={disabled}
                aria-pressed={flagged}
                aria-label={
                  (flagged
                    ? "Bỏ đánh dấu câu "
                    : "Đánh dấu xem lại câu ") + number
                }
                className={[
                  "inline-flex min-w-[26px] min-h-[30px]",
                  "items-center justify-center rounded-[4px]",
                  flagged
                    ? "text-[color:var(--primary)]"
                    : "text-[color:var(--text-muted)]",
                ].join(" ")}
                onClick={() => attempt.toggleFlag(question.id)}
              >
                <AppIcon name="flag" width="14" height="14" />
              </button>
            </span>
          );

  };

  return (
    <div
      className={[
        "mt-[12px] font-[400] min-w-0",
        matching
          ? "grid grid-cols-1 gap-[16px] @[720px]:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] @[720px]:items-start"
          : "",
      ].join(" ")}
    >
      {matching ? (
        <div className="grid min-w-0 content-start gap-[4px]">
          {Array.from(questions.entries()).map(
            ([number, question]) => (
              <div
                key={question.id}
                className="flex flex-wrap items-start gap-x-[12px] gap-y-[4px] py-[8px] border-0 border-b border-solid border-[color:var(--border)]"
              >
                <div className="shrink-0 max-w-full">
                  {renderGap(number)}
                </div>

                <div
                  id={"matching-prompt-" + question.id}
                  className="flex-1 min-w-[min(100%,180px)] pt-[4px]"
                >
                  <Markdown
                    text={question.content}
                    workspace
                  />
                </div>
              </div>
            ),
          )}
        </div>
      ) : (
        <Markdown
          text={content}
          workspace
          preserveLines={
            group.questions[0]?.type !== "SUMMARY_COMPLETION"
          }
          renderGap={renderGap}
        />
      )}

      <div
        role="group"
        aria-label={matching ? "Danh s\u00e1ch l\u1ef1a ch\u1ecdn" : "Danh s\u00e1ch t\u1eeb cho s\u1eb5n"}
        className={[
          "min-w-0 p-[12px] border border-solid border-[color:var(--border)] rounded-[6px]",
          matching ? "mt-0" : "mt-[16px]",
        ].join(" ")}
      >
        <p className="mb-[10px] text-[12px] text-[color:var(--text-muted)]">
          {matching
            ? "Important aspects · A–H"
            : review
              ? "Từ cho sẵn"
              : "Kéo từ vào ô trống hoặc chọn từ và ô cần điền."}
        </p>

        <div className="flex flex-wrap gap-[8px]">
          {options.map((option) => {
            if (review) {
              return (
                <span
                  key={option.key}
                  className="inline-flex min-h-[34px] items-center gap-2 rounded-[5px] border border-solid border-[color:var(--border)] bg-[var(--surface)] px-3 py-1 text-[color:var(--text)]"
                >
                  {(!matching || option.key.trim() !== option.text.trim()) && (
                    <strong>{option.key}.</strong>
                  )}
                  {option.text}
                </span>
              );
            }

            const used = group.questions.some(
              (question) =>
                getChoice(question.id) === option.key,
            );

            const selected =
              selection?.kind === "option" &&
              selection.key === option.key;

            const unavailable = !allowReuse && used;

            return (
              <button
                key={option.key}
                type="button"
                disabled={disabled || unavailable}
                draggable={!disabled && !unavailable}
                aria-pressed={selected}
                className={[
                  "inline-flex items-center gap-[7px]",
                  "min-h-[34px] px-[10px] py-[5px]",
                  "rounded-[5px] border border-solid",
                  "text-[color:var(--text)]",
                  "[@media(max-width:767px)]:min-h-[44px]",
                  selected
                    ? "bg-[var(--secondary)] border-[color:var(--primary)]"
                    : "bg-[var(--surface)] border-[color:var(--control-border)]",
                  unavailable
                    ? "opacity-40 cursor-not-allowed"
                    : "cursor-grab",
                ].join(" ")}
                onClick={() => selectOption(option.key)}
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "copy";

                  event.dataTransfer.setData(
                    DRAG_TYPE,
                    JSON.stringify({
                      groupId: group.id,
                      key: option.key,
                    }),
                  );
                }}
              >
                {(!matching || option.key.trim() !== option.text.trim()) && (
                    <strong>{option.key}.</strong>
                  )}
                <span>{option.text}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
