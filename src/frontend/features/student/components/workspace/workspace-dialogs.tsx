import type { RefObject } from "react";
import { AppIcon } from "@/frontend/components/ui/icons";
import { QuestionButtons } from "./question-navigator";
import { WorkspaceNotice } from "./workspace-notice";
import type { StudentSection, StudentQuestion } from "../../types";
import type { useAttempt } from "../../state/use-attempt";

type AttemptState = ReturnType<typeof useAttempt>;
import s from "../../pages/workspace.module.css";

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
  return <>
    <dialog className={s.modal} ref={submitDialog} aria-labelledby="submit-title" onCancel={() => setSubmitOpen(false)} onClose={() => setSubmitOpen(false)}>
      <div className={`${s.modalHeader} mb-4 flex items-center justify-between gap-4`}><h2 id="submit-title">Xác nhận nộp bài</h2><button type="button" className={s.iconButton} aria-label="Đóng" onClick={() => setSubmitOpen(false)}><AppIcon name="close" /></button></div>
      <p>Sau khi nộp, bạn không thể chỉnh sửa câu trả lời của lần làm bài này.</p>
      <div className={`${s.submitStats} my-6 grid grid-cols-3 gap-3 [@media(max-width:380px)]:gap-2`}><div><strong>{answered}</strong><span>Đã trả lời</span></div><div><strong>{Math.max(0, data.test_version.question_count - answered)}</strong><span>Chưa trả lời</span></div><div><strong>{flagged}</strong><span>Đánh dấu xem lại</span></div></div>
      {answered < data.test_version.question_count && <WorkspaceNotice>Bạn vẫn còn câu chưa trả lời. Có thể quay lại kiểm tra hoặc tiếp tục nộp bài.</WorkspaceNotice>}
      <div className="mt-6 flex justify-end gap-3 [@media(max-width:767px)]:flex-col-reverse [@media(max-width:767px)]:gap-[10px] [@media(max-width:767px)]:[&>button]:w-full"><button type="button" className={s.secondaryButton} onClick={() => setSubmitOpen(false)}>Quay lại làm bài</button><button type="button" className={s.primaryButton} onClick={() => { setSubmitOpen(false); void attempt.submit(); }}>Xác nhận nộp bài<AppIcon name="arrow" width="17" height="17" /></button></div>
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
    <dialog className={[s.modal, s.navigatorModal].join(" ")} ref={navigatorDialog} aria-labelledby="navigator-title" onCancel={() => setNavigatorOpen(false)} onClose={() => setNavigatorOpen(false)}>
      <div className={`${s.modalHeader} mb-4 flex items-center justify-between gap-4`}><h2 id="navigator-title">Bảng câu hỏi</h2><button type="button" className={s.iconButton} aria-label="Đóng bảng câu hỏi" onClick={() => setNavigatorOpen(false)}><AppIcon name="close" /></button></div>
      {sections.map((item) => <div key={item.id}><h3>{listening ? "Section" : "Passage"} {item.order_no}</h3><div className="flex flex-wrap gap-[10px] p-[6px]"><QuestionButtons variant={listening ? "listening" : "reading-dialog"} questions={item.question_groups.flatMap((group) => group.questions)} answers={attempt.answers} flags={attempt.flags} current={activeQuestion} onGo={(question) => goTo(item, question)} /></div></div>)}
    </dialog>
  </>;
}
