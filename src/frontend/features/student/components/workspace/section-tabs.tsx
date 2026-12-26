import { AppIcon } from "@/frontend/components/ui/icons";
import { answeredSlots } from "../../format";
import type { Answers, StudentSection } from "../../types";


export function SectionTabs({
  listening, sections, section, answers,
  sectionAnswered, sectionMarks,
  mobilePane, setMobilePane, goTo, adaptive = false
}: {
  listening: boolean;
  answers: Answers;
  sections: StudentSection[];
  section: StudentSection;
  sectionAnswered: number;
  sectionMarks: number;
  mobilePane: "passage" | "questions";
  adaptive?: boolean;
  setMobilePane: (pane: "passage" | "questions") => void;
  goTo: (target: StudentSection) => void;
}) {
  function passageProgress(item: StudentSection) {
    const questions = item.question_groups.flatMap(
      (group) => group.questions
    );

    const completed = questions.reduce(
      (sum, question) =>
        sum + answeredSlots(question, answers[question.id]),
      0
    );

    const total = questions.reduce(
      (sum, question) => sum + question.marks,
      0
    );

    return `${completed}/${total}`;
  }

  const tabContainerClass = listening
    ? "flex min-h-[64px] shrink-0 items-center gap-[22px] border-b border-solid border-[color:var(--border)] bg-[var(--surface)] px-7 py-2 max-[1201px]:gap-3 max-[1201px]:px-5 max-[768px]:min-h-[58px] max-[768px]:gap-2 max-[768px]:px-[10px] max-[768px]:py-1 [@media(max-height:600px)]:min-h-[52px]"
    : "flex min-h-[48px] shrink-0 items-center";

  const tabListClass = [
    "flex min-w-0 flex-1 items-center overflow-x-auto",
    "[scrollbar-width:thin]",
    "[scrollbar-color:var(--control-border)_var(--surface)]",
    listening
      ? "gap-2 p-[6px] max-[768px]:gap-[6px]"
      : "gap-1"
  ].join(" ");

  return <>
    <div className={tabContainerClass}>
      {listening && (
        <span className="inline-flex shrink-0 items-center gap-2 text-[17px] font-semibold text-[color:var(--text)] max-[768px]:hidden [&>svg]:text-[color:var(--primary)]">
          <AppIcon name="headphones" width="19" height="19" />
          Listening
        </span>
      )}

      <div
        className={tabListClass}
        role="group"
        aria-label="Chọn phần thi"
      >
        {sections.map((item) => {
          const active = section.id === item.id;

          const buttonClass = listening
            ? [
                "min-h-[38px] shrink-0 whitespace-nowrap rounded-[7px] border border-solid px-3 py-[7px] text-[13px] leading-[1.5]",
                "hover:border-[color:var(--brand-accent)] hover:bg-[var(--surface-hover)] hover:text-[color:var(--brand-accent)]",
                "max-[768px]:min-h-9 max-[768px]:px-[9px] max-[768px]:text-xs",
                active
                  ? "border-[color:var(--primary)] bg-[var(--secondary)] font-semibold text-[color:var(--on-secondary)]"
                  : "border-[color:var(--control-border)] bg-[var(--surface)] font-medium text-[color:var(--text-muted)]"
              ].join(" ")
            : [
                "inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-none border-0 border-b-2 border-solid bg-transparent px-3 py-2 text-[13px] leading-[1.5]",
                "hover:bg-[var(--surface-hover)] hover:text-[color:var(--text)] max-[768px]:text-xs",
                "focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-[color:var(--brand-accent)] focus-visible:outline-offset-[-3px]",
                active
                  ? "border-b-[color:var(--primary)] font-semibold text-[color:var(--primary)]"
                  : "border-b-transparent font-medium text-[color:var(--text-muted)]"
              ].join(" ");

          return (
            <button
              key={item.id}
              type="button"
              className={buttonClass}
              data-workspace-local-focus={listening ? undefined : ""}
              aria-pressed={active}
              onClick={() => goTo(item)}
            >
              {listening ? "Section" : "Passage"} {item.order_no}

              {!listening && (
                <small className="text-xs font-normal tabular-nums text-[color:var(--text-muted)]">
                  {passageProgress(item)}
                </small>
              )}

              {listening && item.numbers && (
                <span className="max-[1201px]:hidden">
                  {" (Câu "}{item.numbers[0]}–{item.numbers[1]}{")"}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {listening && (
        <span className="flex shrink-0 items-center gap-[5px] whitespace-nowrap text-xs font-medium leading-[1.5] text-[color:var(--text-muted)] max-[768px]:pr-[6px]">
          Tiến độ:
          <strong className="font-semibold text-[color:var(--text)]">
            {sectionAnswered} / {sectionMarks}
          </strong>

          <span className="ml-[6px] block h-[5px] w-[70px] overflow-hidden rounded-[6px] bg-[var(--secondary)] max-[1201px]:hidden">
            <span
              className="block h-full rounded-[inherit] bg-[var(--primary)]"
              style={{
                width: (sectionMarks
                  ? sectionAnswered / sectionMarks * 100
                  : 0) + "%"
              }}
            />
          </span>
        </span>
      )}
    </div>

    {!listening && !adaptive && (
      <div className="hidden shrink-0 items-center gap-[10px] border-b border-solid border-[color:var(--border)] bg-[var(--surface)] py-2 max-[768px]:flex">
        {(["passage", "questions"] as const).map((pane) => (
          <button
            key={pane}
            type="button"
            aria-pressed={mobilePane === pane}
            onClick={() => setMobilePane(pane)}
            className={[
              "min-h-9 flex-1 rounded-[7px] border border-solid px-3 py-[7px] text-[13px] font-medium leading-[1.5]",
              mobilePane === pane
                ? "border-[color:var(--primary)] bg-[var(--primary)] text-[color:var(--on-primary)]"
                : "border-[color:var(--control-border)] bg-[var(--surface)] text-[color:var(--text-muted)] hover:border-[color:var(--brand-accent)] hover:bg-[var(--surface-hover)]"
            ].join(" ")}
          >
            {pane === "passage" ? "Bài đọc" : "Câu hỏi"}
          </button>
        ))}
      </div>
    )}
  </>;
}
