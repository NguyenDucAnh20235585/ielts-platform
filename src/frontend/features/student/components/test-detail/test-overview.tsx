import type { TestDetail } from "../../types";

export function TestOverview({ test }: { test: TestDetail }) {
  const reading = test.type === "READING";

  return (
    <section
      aria-labelledby="test-heading"
      className="flex min-w-0 flex-col gap-3 border-b border-solid border-[color:var(--border)] pb-6"
    >
      <p className="m-0 text-[14px] font-medium text-[color:var(--primary)]">
        {reading ? "Reading" : "Listening"}
      </p>

      <h1
        id="test-heading"
        className="m-0 text-[clamp(25px,3vw,32px)] font-bold leading-[1.4] tracking-[-0.6px] text-[color:var(--text)] [overflow-wrap:anywhere]"
      >
        {test.title}
      </h1>

      <p className="m-0 flex flex-wrap items-center gap-2 text-[14px] leading-[1.7] text-[color:var(--text-muted)]">
        <span>
          {test.section_count}{" "}
          {reading
            ? test.section_count === 1
              ? "Passage"
              : "Passages"
            : test.section_count === 1
              ? "Section"
              : "Sections"}
        </span>

        <span aria-hidden="true">·</span>

        <span>{test.question_count} câu hỏi</span>
      </p>
    </section>
  );
}
