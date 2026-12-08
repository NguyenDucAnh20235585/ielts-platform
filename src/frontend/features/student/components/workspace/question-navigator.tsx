import type { ReactNode } from "react";
import { AppIcon } from "@/frontend/components/ui/icons";
import { answeredSlots } from "../../format";
import type { Answers, StudentSection, StudentQuestion } from "../../types";
import type { useAttempt } from "../../state/use-attempt";

type AttemptState = ReturnType<typeof useAttempt>;


export function QuestionNavigator({
  answered, data, sectionQuestions, attempt,
  activeQuestion, goTo, section, sections,
  listening, setNavigatorOpen, readingSubmit
}: {
  answered: number;
  data: Pick<NonNullable<AttemptState["payload"]>, "test_version">;
  sectionQuestions: StudentQuestion[];
  attempt: Pick<AttemptState, "answers" | "flags">;
  activeQuestion: string | null;
  goTo: (target: StudentSection, question?: StudentQuestion) => void;
  section: StudentSection;
  sections: StudentSection[];
  listening: boolean;
  setNavigatorOpen: (open: boolean) => void;
  readingSubmit?: ReactNode;
}) {
  const NavigatorContainer = listening ? "footer" : "div";

  const containerClass = listening
    ? "flex min-h-[96px] shrink-0 items-center gap-[22px] border-t border-solid border-[color:var(--border)] bg-[var(--surface)] px-7 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] max-[1201px]:gap-4 max-[1201px]:px-5 max-[768px]:min-h-[76px] max-[768px]:justify-between max-[768px]:gap-[10px] max-[768px]:px-4 max-[381px]:gap-2 max-[381px]:px-3 [@media(max-height:600px)]:min-h-[68px] [@media(max-height:600px)]:pt-2 [@media(max-height:600px)]:pb-[max(8px,env(safe-area-inset-bottom))]"
    : "flex min-h-[48px] min-w-0 shrink-0 flex-nowrap items-center justify-end gap-4 max-[1101px]:justify-between max-[1101px]:gap-2";

  const summaryClass = listening
    ? "flex shrink-0 flex-col gap-[2px] border-r border-solid border-[color:var(--border)] pr-[22px] max-[1201px]:pr-4 max-[768px]:border-0 max-[768px]:pr-0"
    : "order-1 flex shrink-0 items-center gap-[6px] whitespace-nowrap border-l border-solid border-[color:var(--border)] pl-[14px] max-[1101px]:pl-[10px]";

  const centerClass = listening
    ? "min-w-0 flex-1 max-[768px]:hidden"
    : "order-0 min-w-0 flex-[0_1_auto] overflow-hidden max-[1101px]:flex-1";

  const numbersClass = [
    "flex min-w-0 items-center overflow-x-auto",
    "[scrollbar-width:thin]",
    "[scrollbar-color:var(--control-border)_var(--surface)]",
    listening ? "gap-[7px] p-[7px]" : "gap-[6px] px-[5px] py-[7px]"
  ].join(" ");

  const actionClass =
    "inline-flex min-h-10 shrink-0 items-center justify-center gap-[7px] whitespace-nowrap rounded-[7px] border border-solid border-[color:var(--control-border)] bg-[var(--surface)] px-3 py-[9px] text-[13px] font-medium leading-[1.5] text-[color:var(--text)] enabled:hover:border-[color:var(--brand-accent)] enabled:hover:bg-[var(--surface-hover)] enabled:hover:text-[color:var(--brand-accent)]";

  return (
    <NavigatorContainer className={containerClass}>
      {listening && <div className={summaryClass}>
        <strong className={[
          "whitespace-nowrap font-semibold leading-[1.4] tabular-nums",
          listening
            ? "text-[23px] text-[color:var(--primary)] max-[768px]:text-xl"
            : "text-sm text-[color:var(--text)]"
        ].join(" ")}>
          {answered}
          <span className="text-[13px] font-normal leading-[1.5] text-[color:var(--text-muted)]">
            {" / "}{data.test_version.question_count}
          </span>
        </strong>

        <span className={[
          "font-medium leading-[1.5] text-[color:var(--text-muted)]",
          listening ? "text-[11px]" : "text-xs"
        ].join(" ")}>
          Đã trả lời
        </span>
      </div>}

      <div className={centerClass}>
        {listening && (
          <div className="flex items-center gap-4 px-[5px] pb-1 text-[11px] font-normal leading-[1.5] text-[color:var(--text-muted)] max-[901px]:gap-[10px] [@media(max-height:600px)]:hidden">
            <span className="inline-flex items-center gap-[5px] whitespace-nowrap">
              <i className="size-[9px] rounded-[3px] border border-solid border-[color:var(--primary)] bg-[var(--secondary)]" />
              Đã trả lời
            </span>

            <span className="inline-flex items-center gap-[5px] whitespace-nowrap">
              <i className="size-[9px] rounded-[3px] border border-solid border-[color:var(--control-border)] bg-[var(--surface)]" />
              Chưa trả lời
            </span>

            <span className="inline-flex items-center gap-[5px] whitespace-nowrap [&>svg]:text-[color:var(--warning)]">
              <AppIcon name="flag" width="12" height="12" />
              Xem lại
            </span>

            <span className="inline-flex items-center gap-[5px] whitespace-nowrap max-[901px]:hidden">
              <i className="size-[9px] rounded-[3px] border border-solid border-[color:var(--primary)] bg-[var(--primary)]" />
              Câu hiện tại
            </span>
          </div>
        )}

        <nav
          className={numbersClass}
          aria-label="Điều hướng câu hỏi"
        >
          <QuestionButtons
            questions={sectionQuestions}
            answers={attempt.answers}
            flags={attempt.flags}
            current={activeQuestion ?? sectionQuestions[0]?.id ?? null}
            onGo={(question) => goTo(section, question)}
            variant={listening ? "listening" : "reading"}
          />
        </nav>
      </div>

      {!listening && readingSubmit && (
        <div className="order-1 flex shrink-0 items-center border-l border-solid border-[color:var(--border)] pl-3">
          {readingSubmit}
        </div>
      )}

      {listening && (
        <>
          <button
            type="button"
            className={actionClass + " hidden max-[768px]:inline-flex max-[768px]:gap-[6px] max-[768px]:text-[11px] max-[381px]:px-2"}
            onClick={() => setNavigatorOpen(true)}
          >
            <AppIcon name="questions" width="18" height="18" />
            Bảng câu hỏi
          </button>

          <button
            type="button"
            className={actionClass + " max-[901px]:px-[9px] max-[901px]:text-[11px] max-[381px]:gap-[5px] max-[381px]:px-2"}
            disabled={sections.indexOf(section) >= sections.length - 1}
            onClick={() => goTo(sections[sections.indexOf(section) + 1])}
          >
            Section kế tiếp
            <AppIcon name="arrow" width="16" height="16" />
          </button>
        </>
      )}
    </NavigatorContainer>
  );
}

// ========================================
// Shared question number buttons
// ========================================

type QuestionButtonVariant =
  | "reading"
  | "listening"
  | "reading-dialog";

export function QuestionButtons({
  questions,
  answers,
  flags,
  current,
  onGo,
  variant = "listening"
}: {
  questions: StudentQuestion[];
  answers: Answers;
  flags: Record<string, boolean>;
  current: string | null;
  onGo: (question: StudentQuestion) => void;
  variant?: QuestionButtonVariant;
}) {
  return <>{questions.flatMap((question) =>
    question.numbers.map((number, index) => {
      const answered =
        index < answeredSlots(question, answers[question.id]);

      const active = current === question.id;
      const flagged = Boolean(flags[question.id]);

      const reading = variant === "reading";
      const readingDialog = variant === "reading-dialog";

      const dimensions = reading
        ? "h-[30px] w-7 min-w-7 rounded-[4px] max-[768px]:size-[34px] max-[768px]:min-w-[34px]"
        : readingDialog
          ? "h-8 min-w-8 rounded-[4px]"
          : "h-[34px] min-w-[34px] rounded-[7px]";

      const colorClass = reading
        ? answered
          ? "border-[color:var(--primary)] bg-[var(--primary)] font-semibold text-[color:var(--on-primary)] hover:bg-[var(--primary-hover)]"
          : "border-[color:var(--control-border)] bg-transparent font-medium text-[color:var(--text)] hover:bg-[var(--surface-hover)]"
        : active
          ? readingDialog
            ? answered
              ? "border-[color:var(--primary)] bg-[var(--secondary)] font-medium text-[color:var(--on-secondary)] hover:border-[color:var(--primary-hover)] hover:bg-[var(--surface-hover)]"
              : "border-[color:var(--primary)] bg-[var(--surface)] font-medium text-[color:var(--text)] hover:border-[color:var(--primary-hover)] hover:bg-[var(--surface-hover)]"
            : "border-[color:var(--primary)] bg-[var(--primary)] font-medium text-[color:var(--on-primary)] hover:border-[color:var(--primary-hover)] hover:bg-[var(--primary-hover)]"
          : answered
            ? "border-[color:var(--primary)] bg-[var(--secondary)] font-medium text-[color:var(--on-secondary)] hover:border-[color:var(--brand-accent)] hover:bg-[var(--surface-hover)] hover:text-[color:var(--brand-accent)]"
            : "border-[color:var(--control-border)] bg-[var(--surface)] font-medium text-[color:var(--text-muted)] hover:border-[color:var(--brand-accent)] hover:bg-[var(--surface-hover)] hover:text-[color:var(--brand-accent)]";

      const currentClass = active && (reading || readingDialog)
        ? reading
          ? "outline-solid outline-2 outline-offset-1 outline-[color:var(--primary)]"
          : "outline-solid outline-2 outline-offset-1 outline-[color:var(--primary)]"
        : "outline-none";

      const focusClass = reading
        ? "focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[color:var(--brand-accent)]"
        : readingDialog
          ? "focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[color:var(--brand-accent)]"
          : "focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[color:var(--brand-accent)]";

      const flagBorder = flagged && !reading
        ? "border-dashed"
        : "border-solid";

      return (
        <button
          key={number}
          type="button"
          title={
            "Câu " + number +
            (flagged ? " — đánh dấu xem lại" : "")
          }
          aria-label={
            "Đến câu " + number +
            (answered ? ", đã trả lời" : ", chưa trả lời") +
            (flagged ? ", đã đánh dấu" : "")
          }
          aria-current={active ? "step" : undefined}
          data-workspace-local-focus=""
          className={[
            "relative grid shrink-0 place-items-center border px-[5px] py-0 text-[13px] leading-[1.4]",
            dimensions,
            colorClass,
            currentClass,
            focusClass,
            flagBorder
          ].join(" ")}
          onClick={() => onGo(question)}
        >
          {number}

          {flagged && (
            <span
              className={reading
                ? "absolute -right-[2px] -top-[2px] block size-[7px] rounded-full bg-[var(--warning)] shadow-[0_0_0_2px_var(--background)]"
                : "absolute -right-[6px] -top-[7px] grid size-4 place-items-center rounded-full border border-solid border-[color:var(--warning)] bg-[var(--warning-surface)] text-[color:var(--warning)]"
              }
            >
              {!reading && (
                <AppIcon name="flag" width="10" height="10" />
              )}
            </span>
          )}
        </button>
      );
    })
  )}</>;
}
