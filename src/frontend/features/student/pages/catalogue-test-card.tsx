import Link from "next/link";
import { AppIcon } from "@/frontend/components/ui/icons";
import { durationLabel, modeLabel } from "../format";
import type { TestSummary } from "../types";
import s from "./catalogue-test-card.module.css";

export function TestCard({ test }: { test: TestSummary }) {
  const listening = test.type === "LISTENING";
  const activeAttempt = test.active_attempt_id;

  return (
    <article
      className="flex min-w-0 flex-col gap-3 px-1 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-2"
      aria-labelledby={`test-title-${test.id}`}
    >
      <div className="min-w-0 flex-1">
        <h3
          id={`test-title-${test.id}`}
          className="m-0 text-[17px] font-semibold leading-[1.5] text-[color:var(--text)] [overflow-wrap:anywhere]"
        >
          {test.title}
        </h3>

        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-[1.6] text-[color:var(--text-muted)]">
          <span>{listening ? "Listening" : "Reading"}</span>

          <span aria-hidden="true">·</span>

          <span>{test.question_count} câu hỏi</span>

          {test.modes.map((mode) => (
            <span
              key={mode.mode}
              className="inline-flex flex-wrap items-baseline gap-2"
            >
              <span aria-hidden="true">·</span>

              <span>
                {modeLabel(mode.mode)}
                {mode.duration_seconds != null &&
                  mode.duration_seconds > 0 &&
                  `: ${durationLabel(mode.duration_seconds)}`}
              </span>

              {mode.attempts_remaining !== null && (
                <span
                  className={
                    mode.attempts_remaining === 0
                      ? "text-[color:var(--danger)]"
                      : "text-[color:var(--text-muted)]"
                  }
                >
                  ({mode.attempts_remaining} lượt còn lại)
                </span>
              )}
            </span>
          ))}
        </div>

        {activeAttempt && (
          <p className="mb-0 mt-1 text-[12px] font-medium leading-[1.6] text-[color:var(--primary)]">
            Đang làm dở
          </p>
        )}
      </div>

      <Link
        href={
          activeAttempt
            ? "/student/attempts/" + activeAttempt
            : "/student/tests/" + test.id
        }
        aria-label={`${activeAttempt ? "Tiếp tục làm bài" : "Xem đề"} ${test.title}`}
        className={[
          s.action,
          "inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-md px-3 text-[14px] font-semibold leading-[1.5] no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--primary)] sm:self-auto [&>svg]:shrink-0 motion-safe:transition-colors motion-safe:duration-[180ms]",
          activeAttempt
            ? "bg-[var(--secondary)] hover:bg-[var(--surface-hover)]"
            : "bg-transparent hover:bg-[var(--surface-hover)]",
        ].join(" ")}
      >
        {activeAttempt ? "Tiếp tục" : "Xem đề"}

        <AppIcon name="arrow" width="16" height="16" />
      </Link>
    </article>
  );
}
