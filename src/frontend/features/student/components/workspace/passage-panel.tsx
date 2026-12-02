import { Markdown } from "../markdown";
import type { StudentSection } from "../../types";
import s from "../../pages/workspace.module.css";

export function PassagePanel({
  section, listening, mobilePane
}: {
  section: StudentSection;
  listening: boolean;
  mobilePane: "passage" | "questions";
}) {
  return <>
    {!listening && <section className={[s.passagePane, mobilePane !== "passage" ? s.hideMobilePane : ""].join(" ")} aria-label="Bài đọc" tabIndex={0}>
        <span className={s.eyebrow}>Academic Reading · Passage {section.order_no}</span><h2>{section.title || "Reading Passage " + section.order_no}</h2>
        <div className={s.passageInstruction}><Markdown text={section.instruction} classNames={s} /></div><Markdown text={section.content} passage classNames={s} />
      </section>}
  </>;
}
