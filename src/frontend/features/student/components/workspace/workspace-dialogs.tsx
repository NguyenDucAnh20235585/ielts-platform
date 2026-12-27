import type { RefObject } from "react";
import { AppIcon } from "@/frontend/components/ui/icons";
import { QuestionButtons } from "./question-navigator";
import { WorkspaceNotice } from "./workspace-notice";
import type { StudentSection, StudentQuestion } from "../../types";
import type { useAttempt } from "../../state/use-attempt";

type AttemptState = ReturnType<typeof useAttempt>;
const dialogClass = "m-auto max-h-[calc(100dvh_-_48px)] w-[min(600px,calc(100%_-_36px))] overflow-y-auto rounded-2xl border border-solid border-[color:var(--border)] bg-[var(--surface)] p-7 text-[color:var(--text)] [font-family:inherit] [scrollbar-width:thin] [scrollbar-color:var(--control-border)_var(--surface)] backdrop:bg-[color:color-mix(in_srgb,var(--text)_24%,transparent)] backdrop:[backdrop-filter:blur(4px)] [@media(max-width:767px)]:p-[22px]";

const headerClass = "mb-4 flex items-center justify-between gap-4";

const titleClass = "text-xl font-semibold leading-[1.4] tracking-[-0.4px] text-[color:var(--text)]";

const secondaryButtonClass = "inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-solid border-[color:var(--control-border)] bg-[var(--surface)] px-4 py-[10px] text-sm font-semibold leading-[1.5] text-[color:var(--text)] enabled:hover:border-[color:var(--brand-accent)] enabled:hover:bg-[var(--surface-hover)]";

const statClass = "flex min-w-0 flex-col items-center gap-[5px] rounded-[10px] border border-solid border-[color:var(--border)] bg-[var(--background)] px-2 py-4 text-center [@media(max-width:380px)]:px-[6px] [@media(max-width:380px)]:py-3";

const statValueClass = "text-[28px] font-semibold leading-[1.5] text-[color:var(--primary)] [@media(max-width:380px)]:text-2xl";

const statLabelClass = "text-xs font-normal leading-[1.5] text-[color:var(--text-muted)]";

function closeButtonClass(listening: boolean) {
  return [
    "inline-grid shrink-0 place-items-center border border-solid p-0 text-[color:var(--text)] enabled:hover:bg-[var(--surface-hover)] enabled:hover:text-[color:var(--brand-accent)]",
    listening
      ? "size-10 rounded-lg border-[color:var(--control-border)] bg-[var(--surface)] enabled:hover:border-[color:var(--brand-accent)]"
      : "size-9 rounded-[5px] border-transparent bg-transparent"
  ].join(" ");
}


export function SubmitDialog({
  submitDialog, setSubmitOpen, answered,
  flagged, data, attempt
}: {
  submitDialog: RefObject<HTMLDialogElement | null>;
  setSubmitOpen: (open: boolean) => void;
  answered: number;
  flagged: number;
  data: Pick<NonNullable<AttemptState["payload"]>, "test_version">;
  attempt: Pick<AttemptState, "submit">;
}) {
  const listening = data.test_version.type === "LISTENING";

  const primaryButtonClass = [
    "inline-flex shrink-0 items-center justify-center gap-[9px] border border-solid border-[color:color-mix(in_srgb,var(--primary)_94%,black)] bg-[color-mix(in_srgb,var(--primary)_94%,black)] text-sm font-bold leading-[1.5] text-[color:var(--on-primary)] enabled:hover:border-[color:var(--primary-hover)] enabled:hover:bg-[var(--primary-hover)] [@media(max-width:767px)]:gap-[7px] [@media(max-width:767px)]:text-xs",
    listening
      ? "min-h-[42px] rounded-lg px-4 py-[10px] [@media(max-width:767px)]:px-3 [@media(max-width:380px)]:px-[10px]"
      : "min-h-[38px] rounded-[5px] px-[14px] py-[7px]"
  ].join(" ");

  return <>
    <dialog className={dialogClass} ref={submitDialog} aria-labelledby="submit-title" onCancel={() => setSubmitOpen(false)} onClose={() => setSubmitOpen(false)}>
      <div className={headerClass}><h2 className={titleClass} id="submit-title">Xác nhận nộp bài</h2><button type="button" className={closeButtonClass(listening)} aria-label="Đóng" onClick={() => setSubmitOpen(false)}><AppIcon name="close" /></button></div>
      <p className="text-[15px] font-normal leading-[1.6] text-[color:var(--text-muted)]">Sau khi nộp, bạn không thể chỉnh sửa câu trả lời của lần làm bài này.</p>
      <div className="my-6 grid grid-cols-3 gap-3 [@media(max-width:380px)]:gap-2"><div className={statClass}><strong className={statValueClass}>{answered}</strong><span className={statLabelClass}>Đã trả lời</span></div><div className={statClass}><strong className={statValueClass}>{Math.max(0, data.test_version.question_count - answered)}</strong><span className={statLabelClass}>Chưa trả lời</span></div><div className={statClass}><strong className={statValueClass}>{flagged}</strong><span className={statLabelClass}>Đánh dấu xem lại</span></div></div>
      {answered < data.test_version.question_count && <WorkspaceNotice>Bạn vẫn còn câu chưa trả lời. Có thể quay lại kiểm tra hoặc tiếp tục nộp bài.</WorkspaceNotice>}
      <div className="mt-6 flex justify-end gap-3 [@media(max-width:767px)]:flex-col-reverse [@media(max-width:767px)]:gap-[10px] [@media(max-width:767px)]:[&>button]:w-full"><button type="button" className={secondaryButtonClass} onClick={() => setSubmitOpen(false)}>Quay lại làm bài</button><button type="button" className={primaryButtonClass} onClick={() => { setSubmitOpen(false); void attempt.submit(); }}>Xác nhận nộp bài<AppIcon name="arrow" width="17" height="17" /></button></div>
    </dialog>
  </>;
}

export function NavigatorDialog({
  navigatorDialog, setNavigatorOpen,
  sections, listening, attempt,
  activeQuestion, goTo
}: {
  navigatorDialog: RefObject<HTMLDialogElement | null>;
  setNavigatorOpen: (open: boolean) => void;
  sections: StudentSection[];
  listening: boolean;
  attempt: Pick<AttemptState, "answers" | "flags">;
  activeQuestion: string | null;
  goTo: (target: StudentSection, question?: StudentQuestion) => void;
}) {
  return <>
    <dialog className={dialogClass} ref={navigatorDialog} aria-labelledby="navigator-title" onCancel={() => setNavigatorOpen(false)} onClose={() => setNavigatorOpen(false)}>
      <div className={headerClass}><h2 className={titleClass} id="navigator-title">Bảng câu hỏi</h2><button type="button" className={closeButtonClass(listening)} aria-label="Đóng bảng câu hỏi" onClick={() => setNavigatorOpen(false)}><AppIcon name="close" /></button></div>
      <div
        className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-solid border-[color:var(--border)] pb-4 text-xs text-[color:var(--text-muted)]"
        aria-label="Chú giải trạng thái câu hỏi"
      >
        <span className="inline-flex items-center gap-2">
          <i aria-hidden="true" className="size-3 rounded-[3px] border border-solid border-[color:var(--primary)] bg-[var(--secondary)]" />
          Đã trả lời
        </span>

        <span className="inline-flex items-center gap-2">
          <i aria-hidden="true" className="size-3 rounded-[3px] border border-solid border-[color:var(--control-border)] bg-[var(--surface)]" />
          Chưa trả lời
        </span>

        <span className="inline-flex items-center gap-2">
          <AppIcon name="flag" width="13" height="13" />
          Đánh dấu xem lại
        </span>

        <span className="inline-flex items-center gap-2">
          <i aria-hidden="true" className="size-3 rounded-[3px] border border-solid border-[color:var(--primary)] outline-solid outline-2 outline-offset-1 outline-[color:var(--primary)]" />
          Câu hiện tại
        </span>
      </div>
      {sections.map((item) => <div key={item.id}><h3 data-workspace-local-spacing="" className="mt-[22px] mb-3 text-[17px] font-semibold leading-[1.5] text-[color:var(--text)]">{listening ? "Part" : "Passage"} {item.order_no}</h3><div className="flex flex-wrap gap-[10px] p-[6px]"><QuestionButtons variant="reading-dialog" questions={item.question_groups.flatMap((group) => group.questions)} answers={attempt.answers} flags={attempt.flags} current={activeQuestion} onGo={(question) => goTo(item, question)} /></div></div>)}
    </dialog>
  </>;
}
