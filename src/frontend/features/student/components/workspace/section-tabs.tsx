import { AppIcon } from "@/frontend/components/ui/icons";
import type { StudentSection } from "../../types";
import s from "../../pages/workspace.module.css";

export function SectionTabs({
  listening, sections, section,
  sectionAnswered, sectionMarks,
  mobilePane, setMobilePane, goTo
}: {
  listening: boolean;
  sections: StudentSection[];
  section: StudentSection;
  sectionAnswered: number;
  sectionMarks: number;
  mobilePane: "passage" | "questions";
  setMobilePane: (pane: "passage" | "questions") => void;
  goTo: (target: StudentSection) => void;
}) {
  return <>
    <div className={s.workspaceTabs}>
      <span className={s.skillLabel}><AppIcon name={listening ? "headphones" : "book"} width="19" height="19" />{listening ? "Listening" : "Reading"}</span>
      <div className={s.sectionTabs} role="group" aria-label="Chọn phần thi">{sections.map((item) =>
      <button key={item.id} type="button" className={section.id === item.id ? s.sectionTabActive : ""} aria-pressed={section.id === item.id} onClick={() => goTo(item)}>
        {listening ? "Section" : "Passage"} {item.order_no}{item.numbers && <span> (Câu {item.numbers[0]}–{item.numbers[1]})</span>}
      </button>)}</div><span className={s.sectionProgress}>Tiến độ: <strong>{sectionAnswered} / {sectionMarks}</strong><span className={s.progressTrack}><span style={{ width: (sectionMarks ? sectionAnswered / sectionMarks * 100 : 0) + "%" }} /></span></span></div>
    {!listening && <div className={s.mobilePaneTabs}><button type="button" aria-pressed={mobilePane === "passage"} onClick={() => setMobilePane("passage")}>Bài đọc</button><button type="button" aria-pressed={mobilePane === "questions"} onClick={() => setMobilePane("questions")}>Câu hỏi</button></div>}
  </>;
}
