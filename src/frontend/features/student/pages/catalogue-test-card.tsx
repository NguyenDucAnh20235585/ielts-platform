import Link from "next/link";
import FoundationIcon from "@/frontend/features/foundation/foundation-icons";
import { AppIcon } from "@/frontend/components/ui/icons";
import { durationLabel, modeLabel } from "../format";
import type { TestSummary } from "../types";
import s from "./catalogue-test-card.module.css";

export function TestCard({ test }: { test: TestSummary }) {
  const listening = test.type === "LISTENING";
  return (
    <article className="flex min-w-0 flex-col p-[20px] border border-solid border-[color:var(--border)] rounded-[12px] bg-[var(--surface)] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]" aria-labelledby={`test-title-${test.id}`}>
      <div className="flex min-w-0 items-center gap-[10px]">
        <span className="grid size-[38px] shrink-0 place-items-center border border-solid border-[color:var(--border)] rounded-[8px] bg-[var(--secondary)] text-[color:var(--on-secondary)] [&>svg]:size-[21px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
          <FoundationIcon
            name={listening ? "headphones" : "book"}
            width="29"
            height="29"
            strokeWidth="1.3"
          />
        </span>
        <div className="flex min-w-0 flex-col gap-[4px]">
          <span className="text-[color:var(--text)] [font-family:inherit] text-[14px] font-[600] tracking-[0px] leading-[1.2] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
            {listening ? "Listening" : "Reading"}
          </span>
          <div className="flex min-w-0 flex-wrap gap-[5px]">
            {test.active_attempt_id ? (
              <span className="inline-flex min-h-[23px] items-center justify-center px-[7px] py-[3px] border border-solid rounded-[5px] text-[11px] font-[500] leading-[1.6] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] border-[color:var(--primary)] bg-[var(--primary)] text-[color:var(--on-primary)]">Đang làm dở</span>
            ) : (
              test.modes.map((mode) => (
                <span
                  key={mode.mode}
                  className={[
    "inline-flex min-h-[23px] items-center justify-center px-[7px] py-[3px] border border-solid rounded-[5px] text-[11px] font-[500] leading-[1.6] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] border-[color:var(--border)]",
    mode.mode === "PRACTICE"
      ? "bg-[var(--secondary)] text-[color:var(--on-secondary)]"
      : "bg-[var(--background)] text-[color:var(--text-muted)]"
  ].join(" ")}
                >
                  {modeLabel(mode.mode)}
                </span>
              ))
            )}
          </div>
        </div>
      </div>
      <h3
        id={`test-title-${test.id}`}
        className="line-clamp-2 min-h-0 mt-[14px] mb-[6px] mx-0 text-[color:var(--text)] text-[17px] font-[600] leading-[1.45] [overflow-wrap:anywhere] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]"
        title={test.title}
      >
        {test.title}
      </h3>
      <p className="line-clamp-3 min-h-0 m-0 text-[color:var(--text-muted)] text-[13px] leading-[1.6] [overflow-wrap:anywhere] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
        {test.description || "Chọn chế độ phù hợp để bắt đầu luyện tập."}
      </p>
      <div className="flex flex-col gap-[8px] my-[14px] mx-0 py-[10px] px-0 border-0 rounded-none bg-transparent motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
        <p className="flex items-center gap-[6px] m-0 text-[color:var(--text-muted)] text-[13px] leading-[1.7] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
          <AppIcon name="questions" className="shrink-0 text-[color:var(--primary)] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]" width="16" height="16" />
          <strong className="text-[color:var(--text)] font-[600] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">{test.question_count}</strong> câu hỏi
        </p>
        <div className="flex flex-col gap-[6px] pt-[8px] border-t border-solid border-[color:var(--border)] empty:hidden motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
          {test.modes.map((mode) => (
            <div key={mode.mode} className="flex flex-wrap items-center justify-between gap-x-[10px] gap-y-[6px]">
              <span className="flex min-w-0 items-start gap-[6px] text-[color:var(--text-muted)] text-[12px] leading-[1.8] [&>svg]:shrink-0 [&>svg]:mt-[2px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
                <AppIcon name="clock" width="14" height="14" />
                <span>
                  {modeLabel(mode.mode)}: {durationLabel(mode.duration_seconds)}
                </span>
              </span>
              {mode.attempts_remaining !== null && (
                <strong
                  className={[
    "text-[11px] font-[500] leading-[1.8] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]",
    mode.attempts_remaining === 0
      ? "text-[color:var(--danger)]"
      : "text-[color:var(--primary)]"
  ].join(" ")}
                >
                  {mode.attempts_remaining} lượt còn lại
                </strong>
              )}
            </div>
          ))}
        </div>
      </div>
      <Link
        className={`${s.primaryButton} w-full mt-auto inline-flex min-h-[44px] items-center justify-center gap-[9px] px-[16px] py-[11px] border border-solid rounded-[8px] [border-color:color-mix(in_srgb,var(--primary)_94%,black)] bg-[color:color-mix(in_srgb,var(--primary)_94%,black)] text-[13px] font-[700] leading-[1.6] [&:hover]:border-[color:var(--primary-hover)] [&:hover]:bg-[var(--primary-hover)] [&>svg]:shrink-0 motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]`}
        href={
          test.active_attempt_id
            ? "/student/attempts/" + test.active_attempt_id
            : "/student/tests/" + test.id
        }
        aria-label={`${test.active_attempt_id ? "Tiếp tục làm bài" : "Xem đề"} ${test.title}`}
      >
        {test.active_attempt_id ? "Tiếp tục làm bài" : "Xem đề"}
        <AppIcon
          name={test.active_attempt_id ? "play" : "arrow"}
          width="17"
          height="17"
        />
      </Link>
    </article>
  );
}
