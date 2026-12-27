import type { StudentSection } from "../../types";

export function SectionTabs({
  listening,
  sections,
  section,
  answered,
  total,
  goTo
}: {
  listening: boolean;
  sections: StudentSection[];
  section: StudentSection;
  answered: number;
  total: number;
  goTo: (target: StudentSection) => void;
}) {
  return (
    <div
      data-workspace-section-tabs=""
      className="flex min-w-0 shrink-0 items-center border-b border-solid border-[color:var(--border)] bg-[var(--background)]"
    >
      <div
        className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:thin] [scrollbar-color:var(--control-border)_transparent]"
        role="group"
        aria-label="Chọn phần thi"
      >
        {sections.map((item) => {
          const active = section.id === item.id;

          return (
            <button
              key={item.id}
              type="button"
              data-workspace-local-focus=""
              aria-pressed={active}
              onClick={() => goTo(item)}
              className={[
                "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-none border-0 border-b-2 border-solid bg-transparent text-[13px] leading-[1.5]",
                "hover:bg-[var(--surface-hover)] hover:text-[color:var(--text)]",
                "focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-[color:var(--brand-accent)] focus-visible:outline-offset-[-3px]",
                active
                  ? "border-b-[color:var(--primary)] font-semibold text-[color:var(--primary)]"
                  : "border-b-transparent font-medium text-[color:var(--text-muted)]"
              ].join(" ")}
            >
              {listening ? "Part" : "Passage"} {item.order_no}
            </button>
          );
        })}
      </div>

      <span
        className="flex shrink-0 items-center gap-1 whitespace-nowrap text-[13px] font-medium tabular-nums text-[color:var(--text-muted)]"
        aria-label={`Đã trả lời ${answered} trên ${total} câu`}
      >
        <strong className="font-semibold text-[color:var(--text)]">
          {answered}/{total}
        </strong>
        câu
      </span>
    </div>
  );
}
