import { AppIcon } from "@/frontend/components/ui/icons";
import { answeredSlots } from "../../format";
import type { Answers, StudentSection, StudentQuestion } from "../../types";
import type { useAttempt } from "../../state/use-attempt";

type AttemptState = ReturnType<typeof useAttempt>;

export function QuestionNavigator({
  sectionQuestions,
  attempt,
  activeQuestion,
  goTo,
  section,
  sections,
  disabled,
  setNavigatorOpen,
  setSubmitOpen
}: {
  sectionQuestions: StudentQuestion[];
  attempt: Pick<AttemptState, "answers" | "flags">;
  activeQuestion: string | null;
  goTo: (target: StudentSection, question?: StudentQuestion) => void;
  section: StudentSection;
  sections: StudentSection[];
  disabled: boolean;
  setNavigatorOpen: (open: boolean) => void;
  setSubmitOpen: (open: boolean) => void;
}) {
  const currentIndex = sections.findIndex(
    (item) => item.id === section.id
  );

  const nextSection =
    currentIndex >= 0
      ? sections[currentIndex + 1]
      : undefined;

  const actionClass =
    "inline-flex min-h-[38px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[5px] border border-solid px-3 py-[6px] text-[13px] font-medium leading-[1.5]";

  return (
    <footer
      data-workspace-footer=""
      className="flex min-w-0 shrink-0 items-center border-t border-solid border-[color:var(--border)] bg-[var(--background)]"
    >
      <nav
        data-workspace-question-strip=""
        className="flex min-w-0 flex-1 items-center gap-[7px] overflow-x-auto p-[7px] [scrollbar-width:thin] [scrollbar-color:var(--control-border)_transparent]"
        aria-label="Điều hướng câu hỏi"
      >
        <QuestionButtons
          questions={sectionQuestions}
          answers={attempt.answers}
          flags={attempt.flags}
          current={activeQuestion ?? sectionQuestions[0]?.id ?? null}
          onGo={(question) => goTo(section, question)}
          variant="reading-dialog"
        />
      </nav>

      <div
        data-workspace-footer-actions=""
        className="flex shrink-0 items-center gap-2"
      >
        <button
          type="button"
          className={actionClass + " border-[color:var(--control-border)] bg-[var(--surface)] text-[color:var(--text)] enabled:hover:border-[color:var(--brand-accent)] enabled:hover:bg-[var(--surface-hover)]"}
          onClick={() => setNavigatorOpen(true)}
          aria-label="Mở bảng câu hỏi"
          title="Bảng câu hỏi"
        >
          <AppIcon name="questions" width="18" height="18" />
          <span data-workspace-board-label="">Bảng câu hỏi</span>
        </button>

        <button
          type="button"
          className={actionClass + " border-[color:var(--primary)] bg-[var(--primary)] text-[color:var(--on-primary)] enabled:hover:bg-[var(--primary-hover)]"}
          disabled={disabled || currentIndex < 0}
          aria-label={nextSection
            ? "Chuyển đến phần tiếp theo"
            : "Mở xác nhận nộp bài"}
          title={nextSection
            ? "Chuyển đến phần tiếp theo"
            : "Xác nhận nộp bài"}
          onClick={() => {
            if (nextSection) {
              goTo(nextSection);
            } else {
              setSubmitOpen(true);
            }
          }}
        >
          Tiếp theo
          <AppIcon name="arrow" width="16" height="16" />
        </button>
      </div>
    </footer>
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
