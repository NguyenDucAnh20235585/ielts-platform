import Image from "next/image";
import type { RefObject } from "react";
import { Markdown } from "../markdown";
import { QuestionCard } from "../question-card";
import { InlineTextAnswer } from "../inline-text-answer";
import { InlineWordBank } from "../inline-word-bank";
import { ReviewInlineExplanations } from "../review-feedback";
import type { ReviewContext } from "../review-model";
import { getInlineWordBankQuestions } from "../inline-text-questions";
import {
  formatInlineNotes,
  formatInlineFlowChart,
  getInlineTextQuestions,
} from "../inline-text-questions";
import type { StudentSection, StudentQuestion } from "../../types";
import type { useAttempt } from "../../state/use-attempt";

type AttemptState = ReturnType<typeof useAttempt>;
import markdownStyles from "../markdown.workspace.module.css";

function normalizeHeading(value: string): string {
  return value
    .trim()
    .replace(/^#{1,4}\s+/, "")
    .replace(/^\*{1,2}|\*{1,2}$/g, "")
    .replace(/[–—]/g, "-")
    .replace(/\s*-\s*/g, "-")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function QuestionsPanel({
  questionsPane,
  section,
  listening,
  mobilePane,
  adaptive = false,
  sectionMarks,
  sectionQuestions,
  activeQuestion,
  setActiveQuestion,
  attempt,
  disabled,
  review,
}: {
  questionsPane: RefObject<HTMLDivElement | null>;
  section: StudentSection;
  listening: boolean;
  mobilePane: "passage" | "questions";
  adaptive?: boolean;
  sectionMarks: number;
  sectionQuestions: StudentQuestion[];
  activeQuestion: string | null;
  setActiveQuestion: (id: string) => void;
  attempt: Pick<
    AttemptState,
    "answers" | "flags" | "changeAnswer" | "toggleFlag"
  >;
  disabled: boolean;
  review?: ReviewContext;
}) {
  const paneClass = [
    "min-w-0 min-h-0 overflow-y-auto [overscroll-behavior-y:contain] [scrollbar-width:thin] [scroll-padding-block:12px] focus-visible:[outline:3px_solid_var(--brand-accent)] focus-visible:[outline-offset:-4px]",
    listening
      ? "w-[min(980px,100%)] px-[8px] pt-0 pb-[20px] [scrollbar-color:var(--control-border)_var(--background)] text-[length:var(--question-font-size)] leading-[1.6] font-[400] [@media(min-width:1600px)]:px-[12px] [@media(max-width:1200px)_and_(width>767px)]:px-[5px] [@media(max-width:767px)]:flex-1 [@media(max-width:767px)]:px-[6px] [@media(max-width:767px)]:pb-[16px]"
      : "w-auto border-0 rounded-none bg-[var(--background)] px-[clamp(24px,4%,40px)] pt-[32px] pb-[48px] [scrollbar-color:color-mix(in_srgb,var(--control-border)_92%,var(--background))_transparent] [@media(max-width:767px)]:w-full [@media(max-width:767px)]:flex-1 [@media(max-width:767px)]:px-[18px] [@media(max-width:767px)]:pt-[16px] [@media(max-width:767px)]:pb-[32px] text-[length:var(--question-font-size,15px)] leading-[var(--reading-question-line-height,1.6)] font-[400]",
    !adaptive && !listening && mobilePane !== "questions"
      ? "[@media(max-width:767px)]:hidden"
      : "",
  ].join(" ");

  const groupInstructionClass = [
    markdownStyles.groupInstruction,
    "text-[color:var(--text)] leading-[var(--reading-question-line-height,1.6)] font-[400] empty:hidden",
    listening
      ? "mb-[16px] p-[18px] border border-solid border-[color:var(--border)] rounded-[12px] bg-[var(--secondary)] text-[length:var(--question-font-size)]"
      : "mb-[8px] pt-0 px-0 pb-[12px] border-0 border-b border-solid border-[color:var(--border)] rounded-none bg-transparent text-[length:var(--question-font-size,15px)]",
  ].join(" ");

  return (
    <>
      <div
        ref={questionsPane}
        className={paneClass}
        aria-label="Câu hỏi"
        role="region"
        tabIndex={0}
      >
        <div
          className={[
            "flex items-center justify-between gap-[14px]",
            listening
              ? "mb-[20px] py-[4px] [@media(max-width:767px)]:mb-[16px] [@media(max-width:767px)]:pt-[2px]"
              : "absolute w-px h-px overflow-hidden m-0 p-0 [clip-path:inset(50%)]",
          ].join(" ")}
        >
          <div>
            <span className="block text-[12px] font-[500] leading-[1.5] tracking-[0px] normal-case text-[color:var(--text-muted)]">
              {listening ? "Section" : "Passage"} {section.order_no}
            </span>
            <h2
              data-workspace-local-spacing=""
              className="mt-[3px] text-[20px] font-[600] leading-[1.4] tracking-[-0.4px] text-[color:var(--text)]"
            >
              Câu hỏi
            </h2>
          </div>
          <span className="shrink-0 px-[10px] py-[5px] border border-solid border-[color:var(--border)] rounded-[6px] bg-[var(--surface)] text-[color:var(--text-muted)] text-[12px] leading-[1.5] font-[500]">
            {sectionMarks} câu
          </span>
        </div>
        {listening && section.instruction && (
          <div className={groupInstructionClass}>
            <Markdown text={section.instruction} workspace />
          </div>
        )}
        {listening && section.content && (
          <Markdown text={section.content} workspace />
        )}
        {section.question_groups.map((group) => {
          const inlineQuestions = getInlineTextQuestions(group);
          const wordBankQuestions = getInlineWordBankQuestions(group);

          let inlineContent = group.content;

          if (inlineQuestions && inlineContent) {
            if (
              group.questions.every(
                (question) => question.type === "NOTE_COMPLETION",
              )
            ) {
              inlineContent = formatInlineNotes(inlineContent);
            } else if (
              group.questions.every(
                (question) => question.type === "FLOW_CHART_COMPLETION",
              )
            ) {
              inlineContent = formatInlineFlowChart(inlineContent);
            }
          }

          return (
          <section
            className={listening ? "mb-[26px]" : "mb-7"}
            key={group.id}
            aria-label={
              "Nhóm câu " + group.questions.flatMap((q) => q.numbers).join(", ")
            }
          >
            {group.title?.trim() &&
              normalizeHeading(group.title) !==
                normalizeHeading(
                  group.instruction?.trimStart().split(/\r?\n/)[0] ?? "",
                ) && (
                <h3 className="mb-[10px] text-[17px] font-[600] leading-[1.5] text-[color:var(--text)]">
                  {group.title}
                </h3>
              )}

            <div
              className={[
                groupInstructionClass,
                !listening && group.instruction
                  ? "[&>div:first-child]:font-medium"
                  : "",
              ].join(" ")}
            >
              <Markdown text={group.instruction} workspace preserveLines />
              {wordBankQuestions && (
                <InlineWordBank
                  group={group}
                  questions={wordBankQuestions}
                  attempt={attempt}
                  currentQuestionId={
                    activeQuestion ?? sectionQuestions[0]?.id ?? null
                  }
                  disabled={disabled}
                  review={review}
                  onFocusQuestion={setActiveQuestion}
                />
              )}

              {group.content && !wordBankQuestions && (
                <Markdown
                  text={inlineContent}
                  workspace
                  preserveLines={Boolean(inlineQuestions)}
                  renderGap={
                    inlineQuestions
                      ? (number) => {
                          const question = inlineQuestions.get(number);

                          if (!question) {
                            return `{{gap:${number}}}`;
                          }

                          return (
                            <InlineTextAnswer
                              question={question}
                              value={attempt.answers[question.id]}
                              flagged={Boolean(attempt.flags[question.id])}
                              current={
                                (activeQuestion ?? sectionQuestions[0]?.id) ===
                                question.id
                              }
                              disabled={disabled}
                              review={review}
                              onChange={(value) =>
                                attempt.changeAnswer(question.id, value)
                              }
                              onFlag={() =>
                                attempt.toggleFlag(question.id)
                              }
                              onFocus={() =>
                                setActiveQuestion(question.id)
                              }
                            />
                          );
                        }
                      : undefined
                  }
                />
              )}
              {group.options &&
                group.questions.some((q) => q.type.startsWith("MATCHING_")) && (
                  <ul className="grid gap-[8px] mt-[14px] mx-0 mb-0 p-0 list-none">
                    {group.options.map((option) => (
                      <li
                        key={option.key}
                        className={[
                          "flex items-baseline gap-[12px] rounded-[6px] text-[color:var(--text)] leading-[1.6] font-[400]",
                          listening
                            ? "px-[12px] py-[10px] border border-solid border-[color:var(--border)] bg-[var(--surface)] text-[length:var(--question-font-size)]"
                            : "px-0 py-[5px] border-0 bg-transparent text-[length:var(--question-font-size,15px)]",
                        ].join(" ")}
                      >
                        <strong className="min-w-[20px] text-[color:var(--primary)]">
                          {option.key}
                        </strong>
                        {option.text}
                      </li>
                    ))}
                  </ul>
                )}
            </div>
            {group.image && (
              <Image
                className={[
                  "block max-w-full max-h-[460px] object-contain mt-[14px] mx-auto mb-[20px] border border-solid border-[color:var(--border)]",
                  listening ? "rounded-[9px]" : "rounded-[3px]",
                ].join(" ")}
                src={group.image.url}
                alt="Hình minh họa của nhóm câu hỏi"
                width={0}
                height={0}
                unoptimized
                loading="eager"
                style={{ width: "auto", height: "auto" }}
              />
            )}
            {!inlineQuestions && !wordBankQuestions && group.questions.map((question) => (
              <QuestionCard
                key={question.id}
                question={question}
                value={attempt.answers[question.id]}
                workspaceVariant={listening ? "listening" : "reading"}
                flagged={Boolean(attempt.flags[question.id])}
                current={
                  (activeQuestion ?? sectionQuestions[0]?.id) === question.id
                }
                disabled={disabled}
                review={review}
                onChange={(value) => attempt.changeAnswer(question.id, value)}
                onFlag={() => attempt.toggleFlag(question.id)}
                onFocus={() => setActiveQuestion(question.id)}
              />
            ))}

            {review && (inlineQuestions || wordBankQuestions) && (
              <ReviewInlineExplanations
                review={review}
                questionIds={group.questions.map(
                  (question) => question.id
                )}
              />
            )}
          </section>
          );
        })}
      </div>
    </>
  );
}
