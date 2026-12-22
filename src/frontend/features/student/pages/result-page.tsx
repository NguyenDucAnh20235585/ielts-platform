"use client";

import Link from "next/link";
import { useResource } from "../state/use-resource";
import { useStudent } from "../state/student-context";
import {
  StudentThemeShell,
  StudentThemeStatus
} from "../components/student-theme-shell";
import type { ResultPayload, TestDetail } from "../types";

export function ResultPage({ attemptId }: { attemptId: string }) {
  const { user, logout } = useStudent();

  const resource = useResource<ResultPayload>(
    "/api/attempts/" + encodeURIComponent(attemptId) + "/result"
  );

  const result = resource.data?.result;

  const detail = useResource<TestDetail>(
    result ? "/api/tests/" + encodeURIComponent(result.test.id) : null
  );

  const retryMode = detail.data?.modes.find(
    (mode) => mode.mode === result?.mode
  );

  const canRetry = retryMode && retryMode.attempts_remaining !== 0;


  const stats = result
    ? [
        {
          label: "Câu đúng",
          value: result.correct_count,
          color: "var(--success, var(--primary))"
        },
        {
          label: "Câu sai",
          value: result.incorrect_count,
          color: "var(--danger)"
        },
        {
          label: "Bỏ trống",
          value: result.unanswered_count,
          color: "var(--text-muted)"
        }
      ]
    : [];

  const total = stats.reduce((sum, item) => sum + item.value, 0);

  const primaryButton =
    "inline-flex min-h-[44px] items-center justify-center " +
    "rounded-[7px] bg-[var(--primary)] px-5 py-2 " +
    "text-center text-[14px] font-bold leading-[1.5] " +
    "text-[color:var(--on-primary)] " +
    "hover:bg-[var(--primary-hover)] transition-colors duration-150";

  const secondaryButton =
    "inline-flex min-h-[44px] items-center justify-center gap-2 " +
    "rounded-[7px] border border-solid " +
    "border-[color:var(--control-border,var(--border))] " +
    "px-4 py-2 text-center text-[14px] font-semibold " +
    "leading-[1.5] text-[color:var(--text)] " +
    "hover:bg-[var(--surface-hover)] transition-colors duration-150";

  return (
    <StudentThemeShell user={user} onLogout={logout}>
      <div
        data-quiet-result="true"
        className={[
          "mx-auto w-full max-w-[920px] min-w-0",
          "py-4 sm:py-8",
          "text-[15px] leading-[1.6]",
          "text-[color:var(--text)]",
          "[font-family:Segoe_UI,system-ui,Arial,sans-serif]",
          "[@media(max-height:500px)_and_(orientation:landscape)]:py-2"
        ].join(" ")}
      >
        {resource.loading ? (
          <StudentThemeStatus
            loading
            headingAs="h1"
            title="Đang tải kết quả…"
            description="Đang tổng hợp kết quả bài làm."
          />
        ) : resource.error ? (
          <StudentThemeStatus
            error
            headingAs="h1"
            title="Kết quả chưa sẵn sàng"
            description={resource.error.message}
            onRetry={resource.reload}
          />
        ) : !result ? (
          <StudentThemeStatus
            headingAs="h1"
            title="Chưa có kết quả bài làm"
            description="Bạn có thể trở về lịch sử làm bài."
          />
        ) : (
          <>
            <header className="min-w-0 pb-6 [@media(max-height:500px)_and_(orientation:landscape)]:pb-3">
              <h1 className="m-0 text-[28px] font-bold leading-[1.3] md:text-[30px]">
                Kết quả bài làm
              </h1>

              <p className="mt-2 mb-0 text-[15px] font-normal leading-[1.6] text-[color:var(--text-muted)] [overflow-wrap:anywhere]">
                {result.test.title}
              </p>
            </header>

            <div className={[
              "grid min-w-0 gap-6",
              "border-y border-solid border-[color:var(--border)]",
              "py-6 sm:py-8",
              "sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]",
              "[@media(min-width:600px)_and_(max-height:500px)_and_(orientation:landscape)]:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]",
              "[@media(max-height:500px)_and_(orientation:landscape)]:py-3"
            ].join(" ")}>

              <div className="flex min-w-0 flex-col items-center justify-center sm:items-start">
                <span className="text-[13px] font-normal leading-[1.6] text-[color:var(--text-muted)]">
                  {result.band_score === null
                    ? "Kết quả"
                    : "Band tham khảo"}
                </span>

                <strong className="mt-1 text-[48px] font-semibold leading-[1.2] tabular-nums">
                  {result.band_score === null
                    ? result.raw_score + "/" + result.max_score
                    : result.band_score.toFixed(1)}
                </strong>

                {result.band_score !== null && (
                  <span className="mt-2 text-[17px] font-semibold leading-[1.5] tabular-nums">
                    {result.raw_score}/{result.max_score}
                  </span>
                )}
              </div>

              <div className="flex min-w-0 flex-col justify-center gap-4">
                <div className="grid grid-cols-3 gap-2 sm:gap-4">
                  {stats.map((item) => (
                    <div
                      key={item.label}
                      className="flex min-w-0 flex-col items-center gap-1 text-center"
                    >
                      <strong
                        className="text-[28px] font-semibold leading-[1.3] tabular-nums"
                        style={{ color: item.color }}
                      >
                        {item.value}
                      </strong>

                      <span className="text-[13px] font-normal leading-[1.6] text-[color:var(--text-muted)]">
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>

                {total > 0 && (
                  <div
                    aria-hidden="true"
                    className="flex h-[6px] w-full overflow-hidden rounded-full bg-[var(--secondary)]"
                  >
                    {stats.slice(0, 2).map((item) => (
                      <span
                        key={item.label}
                        className="h-full"
                        style={{
                          width: (100 * item.value / total) + "%",
                          backgroundColor: item.color
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {!result.answers_visible && (
              <p className="mt-4 text-[13px] font-normal leading-[1.6] text-[color:var(--text-muted)]">
                Đề này không công khai đáp án và lời giải.
              </p>
            )}

            <div className={[
              "grid min-w-0 grid-cols-2 gap-3 pt-6",
              "sm:flex sm:flex-wrap sm:items-center",
              "[@media(max-height:500px)_and_(orientation:landscape)]:pt-3"
            ].join(" ")}>

              <Link
                href={
                  "/student/attempts/" +
                  encodeURIComponent(attemptId) +
                  "/review"
                }
                className={
                  primaryButton +
                  " col-span-2 sm:col-span-1"
                }
              >
                Xem lại bài làm
              </Link>

              {canRetry && (
                <Link
                  href={
                    "/student/tests/" +
                    encodeURIComponent(result.test.id) +
                    "?mode=" + result.mode
                  }
                  className={
                    secondaryButton +
                    " col-span-2 sm:col-span-1"
                  }
                >
                  Làm lại
                </Link>
              )}

              <Link
                href="/student/history"
                className={secondaryButton + " sm:ml-auto"}
              >
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0"
                >
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>
                  <path d="M3 3v5h5"/>
                  <path d="M12 7v5l3 2"/>
                </svg>
                <span>Lịch sử làm bài</span>
              </Link>

              <Link
                href="/student/tests"
                className={secondaryButton}
              >
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0"
                >
                  <path d="M4 5h6v15H4z"/>
                  <path d="M10 5h5v15h-5z"/>
                  <path d="m16 6 4-1 3 14-4 1z"/>
                </svg>
                <span>Thư viện đề</span>
              </Link>
            </div>
          </>
        )}
      </div>
    </StudentThemeShell>
  );
}
