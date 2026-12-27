import { Markdown } from "../markdown";
import { formatPassageContent } from "../inline-text-questions";
import type { StudentSection } from "../../types";

export function PassagePanel({
  section, listening, mobilePane, adaptive = false
}: {
  section: StudentSection;
  listening: boolean;
  mobilePane: "passage" | "questions";
  adaptive?: boolean;
}) {
  return <>
    {!listening && <section className={[
          "min-w-0 min-h-0 overflow-y-auto [overscroll-behavior-y:contain] [scrollbar-width:thin] [scroll-padding-block:12px] focus-visible:[outline:3px_solid_var(--brand-accent)] focus-visible:[outline-offset:-4px] w-auto border-0 rounded-none bg-[var(--surface)] px-[clamp(24px,4%,40px)] pt-[32px] pb-[48px] [scrollbar-color:color-mix(in_srgb,var(--control-border)_92%,var(--surface))_transparent] [@media(max-width:767px)]:w-full [@media(max-width:767px)]:flex-1 [@media(max-width:767px)]:px-[18px] [@media(max-width:767px)]:pt-[16px] [@media(max-width:767px)]:pb-[32px]",
          !adaptive && mobilePane !== "passage" ? "[@media(max-width:767px)]:hidden" : ""
        ].join(" ")} aria-label="Bài đọc" tabIndex={0}>
        <div className="mx-auto w-full min-w-0 max-w-[clamp(72ch,75%,80ch)] text-[length:var(--passage-font-size,17px)]">
          <span className="text-[12px] font-[500] leading-[1.5] tracking-[0px] normal-case text-[color:var(--text-muted)] hidden">Academic Reading · Passage {section.order_no}</span><h2 data-workspace-local-spacing="" className="m-0 mb-[24px] text-center text-[22px] font-[600] leading-[1.4] tracking-[0px] text-[color:var(--text)] [overflow-wrap:anywhere]">{section.title || "Reading Passage " + section.order_no}</h2>
          <div className="mb-[20px] pb-[16px] border-b border-solid border-[color:var(--border)] text-[color:var(--text)] text-[length:var(--passage-font-size,17px)] not-italic leading-[1.6] font-[400] empty:hidden"><Markdown text={section.instruction} workspace /></div><Markdown text={formatPassageContent(section.content, section.title)} passage workspace />
        </div>
      </section>}
  </>;
}
