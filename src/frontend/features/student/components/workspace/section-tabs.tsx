import { AppIcon } from "@/frontend/components/ui/icons";
import { answeredSlots } from "../../format";
import type { Answers, StudentSection } from "../../types";
import s from "../../pages/workspace.module.css";

export function SectionTabs({
  listening, sections, section, answers,
  sectionAnswered, sectionMarks,
  mobilePane, setMobilePane, goTo
}: {
  listening: boolean;
  answers: Answers;
  sections: StudentSection[];
  section: StudentSection;
  sectionAnswered: number;
  sectionMarks: number;
  mobilePane: "passage" | "questions";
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

  return <>
    <div className={s.workspaceTabs}>
      <span className={s.skillLabel}><AppIcon name={listening ? "headphones" : "book"} width="19" height="19" />{listening ? "Listening" : "Reading"}</span>
      <div className={`${s.sectionTabs} flex min-w-0 flex-1 items-center overflow-x-auto`} role="group" aria-label="Chọn phần thi">{sections.map((item) =>
      <button key={item.id} type="button" className={section.id === item.id ? s.sectionTabActive : ""} aria-pressed={section.id === item.id} onClick={() => goTo(item)}>
        {listening ? "Section" : "Passage"} {item.order_no}{!listening && <small className="ml-[6px] text-[12px] font-normal tabular-nums text-[color:var(--text-muted)]">{passageProgress(item)}</small>}{item.numbers && <span> (Câu {item.numbers[0]}–{item.numbers[1]})</span>}
      </button>)}</div><span className={s.sectionProgress}>Tiến độ: <strong>{sectionAnswered} / {sectionMarks}</strong><span className={s.progressTrack}><span style={{ width: (sectionMarks ? sectionAnswered / sectionMarks * 100 : 0) + "%" }} /></span></span></div>
    {!listening && <div className={s.mobilePaneTabs}><button type="button" aria-pressed={mobilePane === "passage"} onClick={() => setMobilePane("passage")}>Bài đọc</button><button type="button" aria-pressed={mobilePane === "questions"} onClick={() => setMobilePane("questions")}>Câu hỏi</button></div>}
  </>;
}
