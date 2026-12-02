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
    {!listening && <section className={[
          "min-w-0 min-h-0 overflow-y-auto [overscroll-behavior-y:contain] [scrollbar-width:thin] [scroll-padding-block:12px] focus-visible:[outline:3px_solid_var(--brand-accent)] focus-visible:[outline-offset:-4px] w-auto border-0 rounded-none bg-[var(--surface)] px-[28px] py-[24px] [scrollbar-color:var(--control-border)_var(--surface)] [@media(max-width:767px)]:w-full [@media(max-width:767px)]:flex-1 [@media(max-width:767px)]:px-[18px] [@media(max-width:767px)]:py-[16px]",
          mobilePane !== "passage" ? "[@media(max-width:767px)]:hidden" : ""
        ].join(" ")} aria-label="Bài đọc" tabIndex={0}>
        <span className="text-[12px] font-[500] leading-[1.5] tracking-[0px] normal-case text-[color:var(--text-muted)] hidden">Academic Reading · Passage {section.order_no}</span><h2 data-workspace-local-spacing="" className="m-0 mb-[20px] text-[22px] font-[600] leading-[1.4] tracking-[0px] text-[color:var(--text)] [overflow-wrap:anywhere]">{section.title || "Reading Passage " + section.order_no}</h2>
        <div className="mb-[16px] pb-[12px] border-b border-solid border-[color:var(--border)] text-[color:var(--text)] text-[length:var(--passage-font-size,17px)] not-italic leading-[1.6] font-[400] empty:hidden"><Markdown text={section.instruction} classNames={s} /></div><Markdown text={section.content} passage classNames={s} />
      </section>}
  </>;
}
