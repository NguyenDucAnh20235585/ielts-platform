"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { studentApi, jsonBody, errorText, StudentApiError } from "../api";
import { useResource } from "../state/use-resource";
import { startStudentAttempt } from "../state/start-attempt";
import { useStudent } from "../state/student-context";
import { StudentThemeShell, StudentThemeStatus } from "../components/student-theme-shell";
import { AppIcon } from "@/frontend/components/ui/icons";
import { modeLabel } from "../format";
import type { Mode, StartPayload, TestDetail } from "../types";
import { TestOverview } from "../components/test-detail/test-overview";
import { ModeCard } from "../components/test-detail/mode-card";
import s from "./test-detail.module.css";

export function TestDetailPage({ testId, initialMode = null }: { testId: string; initialMode?: Mode | null }) {
  const router = useRouter();
  const { user, logout } = useStudent();
  const resource = useResource<TestDetail>("/api/tests/" + encodeURIComponent(testId));
  const [selected, setSelected] = useState<Mode | null>(initialMode);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startRequest = useRef<AbortController | null>(null);

  const test = resource.data;
  const mode =
    test?.modes.find(
      (item) => item.mode === (test.active_attempt?.mode ?? selected),
    ) ?? test?.modes[0];

  useEffect(() => {
    return () => {
      startRequest.current?.abort();
      startRequest.current = null;
    };
  }, [testId]);

  async function start() {
    if (!test || startRequest.current) return;
    if (!test.active_attempt && !mode) return;

    const controller = new AbortController();
    startRequest.current = controller;

    let attemptId = test.active_attempt?.attempt_id;
    let navigating = false;

    setStarting(true);
    setError(null);

    try {
      if (!attemptId) {
        if (!mode) return;

        const data = await studentApi<StartPayload>(
          "/api/tests/" + testId + "/attempts",
          {
            method: "POST",
            body: jsonBody({ mode: mode.mode }),
            signal: controller.signal,
          },
        );

        attemptId = data.attempt.id;
      }

      controller.signal.throwIfAborted();

      const destination = await startStudentAttempt(
        attemptId,
        controller.signal,
      );

      if (controller.signal.aborted) return;

      router.push(destination);
      navigating = true;
    } catch (err) {
      if (controller.signal.aborted) return;

      if (
        err instanceof StudentApiError &&
        err.code === "ACTIVE_ATTEMPT_EXISTS" &&
        typeof err.details?.attempt_id === "string"
      ) {
        router.push("/student/attempts/" + err.details.attempt_id);
        navigating = true;
      } else {
        setError(errorText(err));

        if (attemptId) resource.reload();
      }
    } finally {
      if (!navigating && startRequest.current === controller) {
        startRequest.current = null;

        if (!controller.signal.aborted) {
          setStarting(false);
        }
      }
    }
  }
  return (
    <StudentThemeShell user={user} onLogout={logout}>
      <div
        className={`${s.detail} mx-auto flex w-full max-w-[780px] min-w-0 flex-col gap-6 text-[14px] leading-[1.6] text-[color:var(--text)]`}
        data-quiet-detail="true"
      >
        <div>
          <Link
            href="/student/tests"
            className={`${s.textLink} inline-flex min-h-[40px] items-center gap-2 rounded-sm text-[13px] font-medium underline-offset-4`}
          >
            <AppIcon name="back" width="16" height="16" />
            Quay lại thư viện
          </Link>
        </div>

        {resource.loading ? (
          <StudentThemeStatus
            loading
            headingAs="h1"
            title="Đang tải chi tiết đề…"
          />
        ) : resource.error ? (
          <StudentThemeStatus
            error
            headingAs="h1"
            title="Chưa thể mở đề"
            description={resource.error.message}
            onRetry={resource.reload}
          />
        ) : !test ? (
          <StudentThemeStatus
            headingAs="h1"
            title="Không tìm thấy đề"
            description="Bạn có thể quay lại thư viện để chọn một đề khác."
          />
        ) : (
          <>
            <TestOverview test={test} />

            {test.active_attempt && (
              <section
                aria-labelledby="active-attempt-heading"
                className="flex min-w-0 flex-col gap-2 rounded-lg border border-solid border-[color:var(--border)] bg-[var(--secondary)] px-4 py-3 text-[color:var(--on-secondary)]"
              >
                <h2
                  id="active-attempt-heading"
                  className="m-0 text-[14px] font-semibold leading-[1.6]"
                >
                  Bạn có một bài chưa hoàn tất
                </h2>

                <p className="m-0 text-[13px] leading-[1.7]">
                  {test.active_attempt.status === "CREATED"
                    ? "Bài làm chưa bắt đầu tính thời gian."
                    : "Tiếp tục lần làm bài " +
                      modeLabel(test.active_attempt.mode).toLowerCase() +
                      " hiện tại để giữ tiến trình và thời gian đã bắt đầu."}
                </p>
              </section>
            )}

            <section
              aria-labelledby="mode-heading"
              className="flex min-w-0 flex-col gap-3"
            >
              <h2
                id="mode-heading"
                className="m-0 text-[18px] font-semibold leading-[1.5]"
              >
                Chọn chế độ làm bài
              </h2>

              {test.modes.length ? (
                <fieldset
                  className="m-0 min-w-0 border-0 p-0"
                  aria-labelledby="mode-heading"
                >
                  <legend className="sr-only">
                    Chế độ làm bài
                  </legend>

                  <div className="flex min-w-0 flex-col gap-3">
                    {test.modes.map((item) => (
                      <ModeCard
                        key={item.mode}
                        mode={item}
                        type={test.type}
                        selected={mode?.mode === item.mode}
                        disabled={
                          starting ||
                          Boolean(
                            test.active_attempt &&
                              test.active_attempt.mode !== item.mode,
                          )
                        }
                        onSelect={() => {
                          setSelected(item.mode);
                          setError(null);
                        }}
                      />
                    ))}
                  </div>
                </fieldset>
              ) : (
                <StudentThemeStatus
                  title="Chưa có chế độ làm bài"
                  description="Đề này hiện chưa có chế độ khả dụng. Bạn có thể chọn một đề khác trong thư viện."
                />
              )}
            </section>

            {error && (
              <div
                role="alert"
                className="flex min-w-0 items-start gap-3 rounded-lg border border-solid border-[color:var(--danger)] bg-[var(--danger-surface)] p-4 text-[color:var(--danger)]"
              >
                <AppIcon
                  name="info"
                  className="shrink-0"
                  width="20"
                  height="20"
                />

                <p className="m-0 text-[13px] leading-[1.7] [overflow-wrap:anywhere]">
                  {error}
                </p>
              </div>
            )}

            {!test.active_attempt && mode?.attempts_remaining === 0 && (
              <p
                role="status"
                className="m-0 text-[13px] text-[color:var(--danger)]"
              >
                Chế độ này đã hết lượt làm.
              </p>
            )}

            <div className="flex min-w-0 flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                {(test.modes.length > 0 || test.active_attempt) && (
                  <p className="m-0 text-[12px] leading-[1.8] text-[color:var(--text-muted)]">
                    Đáp án được tự động lưu. Kết quả được chấm sau khi nộp bài.
                  </p>
                )}
              </div>

              <button
                type="button"
                className={`${s.primaryButton} inline-flex min-h-[46px] shrink-0 items-center justify-center gap-3 rounded-lg border border-solid border-[color:var(--primary)] bg-[var(--primary)] px-5 py-3 text-[14px] font-semibold leading-[1.5] enabled:hover:bg-[var(--primary-hover)] disabled:opacity-50 motion-safe:transition-colors motion-safe:duration-[180ms]`}
                aria-busy={starting}
                disabled={
                  starting ||
                  (!test.active_attempt &&
                    (!mode || mode.attempts_remaining === 0))
                }
                onClick={() => void start()}
              >
                {starting
                  ? "Đang bắt đầu…"
                  : test.active_attempt?.status === "CREATED"
                    ? "Bắt đầu làm bài"
                    : test.active_attempt
                      ? "Tiếp tục làm bài"
                      : mode?.attempts_remaining === 0
                        ? "Đã hết lượt làm"
                        : "Bắt đầu làm bài"}

                {starting ? (
                  <span
                    className={`${s.spinner} size-[17px] shrink-0 rounded-full border-2 border-solid border-current [border-right-color:transparent]`}
                    aria-hidden="true"
                  />
                ) : (
                  <AppIcon name="arrow" width="18" height="18" />
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </StudentThemeShell>
  );
}
