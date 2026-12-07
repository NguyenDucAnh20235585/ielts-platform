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
      <div className={`${s.detail} flex min-w-0 flex-col gap-[20px] text-[color:var(--text)] text-[14px] leading-[1.6] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]`} data-quiet-detail="true">
        <nav className={`${s.breadcrumb} [&>ol]:flex [&>ol]:min-w-0 [&>ol]:items-center [&>ol]:gap-[10px] [&>ol]:m-0 [&>ol]:p-0 [&>ol]:list-none [&_li]:flex [&_li]:min-w-0 [&_li]:items-center [&_li]:gap-[10px] [&_li]:text-[color:var(--text-muted)] [&_li]:text-[12px] [&_li]:leading-[1.8] [&_li]:[@media(max-width:600px)]:text-[11px] [&_li]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] [&_li:first-child]:shrink-0 [&_a]:inline-flex [&_a]:min-h-[32px] [&_a]:shrink-0 [&_a]:items-center [&_a]:gap-[7px] [&_a]:underline-offset-[4px] [&_a]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]`} aria-label="Đường dẫn">
          <ol>
            <li><Link href="/student/tests"><AppIcon name="library" width="16" height="16" />Thư viện đề</Link></li>
            <li className="[&>span:last-child]:min-w-0 [&>span:last-child]:truncate"><span aria-hidden="true">/</span><span aria-current="page" title={test?.title}>{test?.title ?? "Chi tiết đề"}</span></li>
          </ol>
        </nav>

        {resource.loading ? (
          <StudentThemeStatus loading headingAs="h1" title="Đang tải chi tiết đề…" />
        ) : resource.error ? (
          <StudentThemeStatus error headingAs="h1" title="Chưa thể mở đề" description={resource.error.message} onRetry={resource.reload} />
        ) : !test ? (
          <StudentThemeStatus headingAs="h1" title="Không tìm thấy đề" description="Bạn có thể quay lại thư viện để chọn một đề khác.">
            <Link href="/student/tests" className={`${s.textLink} inline-flex min-h-[40px] items-center justify-center gap-[7px] text-[12px] font-[500] leading-[1.7] underline-offset-[4px] [&>svg]:shrink-0 motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]`}>Quay lại thư viện<AppIcon name="arrow" width="16" height="16" /></Link>
          </StudentThemeStatus>
        ) : (
          <>
            <TestOverview test={test} mode={mode} />

            {test.active_attempt && (
              <section className="flex min-w-0 items-center gap-[18px] p-[22px] border border-solid border-[color:var(--border)] rounded-[16px] bg-[var(--secondary)] [@media(max-width:900px)]:flex-wrap [@media(max-width:600px)]:gap-[14px] [@media(max-width:600px)]:p-[18px] [@media(max-width:600px)]:rounded-[14px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]" aria-labelledby="active-attempt-heading">
                <span className="grid size-[48px] shrink-0 place-items-center rounded-[12px] bg-[var(--surface)] text-[color:var(--primary)] [@media(max-width:600px)]:size-[40px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]"><AppIcon name="history" width="24" height="24" /></span>
                <div className="min-w-0 [flex:1] [@media(max-width:600px)]:basis-[calc(100%_-_54px)] [&>p]:mt-[8px] [&>p]:mx-0 [&>p]:mb-0 [&>p]:text-[color:var(--on-secondary)] [&>p]:text-[12px] [&>p]:leading-[1.9] [&>p]:[@media(max-width:600px)]:text-[11px] [&>p]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
                  <div className="flex items-center flex-wrap gap-y-[8px] gap-x-[12px] [&>h2]:m-0 [&>h2]:text-[color:var(--on-secondary)] [&>h2]:text-[14px] [&>h2]:font-[600] [&>h2]:leading-[1.8] [&>h2]:[@media(max-width:600px)]:text-[13px] [&>h2]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]"><h2 id="active-attempt-heading">Bạn có một bài chưa hoàn tất</h2><span className="inline-flex items-center px-[8px] py-[3px] border border-solid border-[color:var(--primary)] rounded-[5px] bg-[var(--primary)] text-[color:var(--on-primary)] text-[9px] font-[500] leading-[1.6] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">{test.active_attempt.status === "CREATED" ? "Chưa bắt đầu" : "Đang làm"}</span></div>
                  <p>{test.active_attempt.status === "CREATED" ? "Bài làm chưa bắt đầu tính thời gian." : "Tiếp tục lần làm bài " + modeLabel(test.active_attempt.mode).toLowerCase() + " hiện tại để giữ tiến trình và thời gian đã bắt đầu."}</p>
                </div>
                <button type="button" className={`${s.primaryButton} inline-flex min-h-[44px] shrink-0 items-center justify-center gap-[9px] px-[18px] py-[11px] border border-solid rounded-[8px] [border-color:color-mix(in_srgb,var(--primary)_94%,black)] bg-[color:color-mix(in_srgb,var(--primary)_94%,black)] text-[13px] font-[700] leading-[1.6] [&:hover:not(:disabled)]:border-[color:var(--primary-hover)] [&:hover:not(:disabled)]:bg-[var(--primary-hover)] disabled:opacity-[0.6] [&>svg]:shrink-0 motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] [@media(max-width:900px)]:ml-auto [@media(max-width:600px)]:w-full`} disabled={starting} aria-busy={starting} onClick={() => void start()}>{starting ? "Đang bắt đầu…" : test.active_attempt.status === "CREATED" ? "Bắt đầu làm bài" : "Tiếp tục ngay"}<AppIcon name="arrow" width="17" height="17" /></button>
              </section>
            )}

            <section aria-labelledby="mode-heading">
              <div className="flex flex-col items-start gap-[8px] mb-[12px] [@media(max-width:600px)]:mb-[18px] [&>h2]:m-0 [&>h2]:text-[color:var(--text)] [&>h2]:text-[19px] [&>h2]:font-[600] [&>h2]:tracking-[-0.3px] [&>h2]:leading-[1.6] [&>h2]:[@media(max-width:600px)]:text-[17px] [&>h2]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] [&>p]:m-0 [&>p]:text-[color:var(--text-muted)] [&>p]:text-[12px] [&>p]:leading-[1.9] [&>p]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
                <h2 id="mode-heading">Chọn chế độ làm bài</h2>
                <p>Lựa chọn luyện tập linh hoạt hoặc thi thử có giới hạn thời gian.</p>
              </div>
              {test.modes.length ? (
                <fieldset className="min-w-0 m-0 p-0 border-0" aria-labelledby="mode-heading">
                  <legend className="absolute size-px overflow-hidden p-0 border-0 whitespace-nowrap [clip-path:inset(50%)]">Chế độ làm bài</legend>
                  <div className="grid grid-cols-2 gap-[22px] [@media(max-width:900px)]:gap-[18px] [@media(max-width:700px)]:grid-cols-1">
                    {test.modes.map((item) => (
                      <ModeCard key={item.mode} mode={item} type={test.type} selected={mode?.mode === item.mode}
                        disabled={starting || Boolean(test.active_attempt && test.active_attempt.mode !== item.mode)}
                        onSelect={() => { setSelected(item.mode); setError(null); }} />
                    ))}
                  </div>
                </fieldset>
              ) : (
                <StudentThemeStatus title="Chưa có chế độ làm bài" description="Đề này hiện chưa có chế độ khả dụng. Bạn có thể chọn một đề khác trong thư viện." />
              )}
            </section>

            <section className="min-w-0 p-[20px] border border-solid border-[color:var(--border)] rounded-[12px] bg-[var(--surface)] [@media(max-width:600px)_and_(width>380px)]:p-[22px] [@media(max-width:600px)]:rounded-[14px] [@media(max-width:380px)]:p-[18px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]" aria-labelledby="structure-heading">
              <div className="flex flex-col items-start gap-[8px] mb-[12px] [@media(max-width:600px)]:mb-[18px] [&>h2]:m-0 [&>h2]:text-[color:var(--text)] [&>h2]:text-[19px] [&>h2]:font-[600] [&>h2]:tracking-[-0.3px] [&>h2]:leading-[1.6] [&>h2]:[@media(max-width:600px)]:text-[17px] [&>h2]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] [&>p]:m-0 [&>p]:text-[color:var(--text-muted)] [&>p]:text-[12px] [&>p]:leading-[1.9] [&>p]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]"><h2 id="structure-heading">Cấu trúc bài thi</h2><p>Nội dung từng phần và câu hỏi được mở khi bạn bắt đầu làm bài.</p></div>
              <ol className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-[12px] m-0 p-0 list-none [@media(max-width:600px)]:grid-cols-[minmax(0,1fr)] [&>li]:flex [&>li]:min-w-0 [&>li]:items-center [&>li]:gap-[10px] [&>li]:p-[14px] [&>li]:border [&>li]:border-solid [&>li]:border-[color:var(--border)] [&>li]:rounded-[10px] [&>li]:bg-[var(--background)] [&>li]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] [&_strong]:min-w-0 [&_strong]:text-[color:var(--text)] [&_strong]:text-[12px] [&_strong]:font-[500] [&_strong]:leading-[1.8] [&_strong]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] [&_svg]:shrink-0 [&_svg]:ml-auto [&_svg]:text-[color:var(--primary)] [&_svg]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
                {Array.from({ length: test.section_count }, (_, i) => (
                  <li key={i}><span className="grid size-[28px] shrink-0 place-items-center rounded-[7px] bg-[var(--secondary)] text-[color:var(--on-secondary)] text-[11px] font-[600] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">{i + 1}</span><strong>{test.type === "READING" ? "Passage" : "Section"} {i + 1}</strong><AppIcon name={test.type === "READING" ? "book" : "headphones"} width="19" height="19" /></li>
                ))}
              </ol>
            </section>

            {error && <div className="flex items-start gap-[10px] px-[18px] py-[16px] border border-solid border-[color:var(--danger)] rounded-[12px] bg-[var(--danger-surface)] text-[color:var(--danger)] [&>svg]:shrink-0 [&>svg]:mt-[2px] [&>p]:m-0 [&>p]:text-[12px] [&>p]:leading-[1.9] [&>p]:[overflow-wrap:anywhere] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]" role="alert"><AppIcon name="info" width="20" height="20" /><p>{error}</p></div>}

            <div className="static flex items-center justify-between flex-wrap gap-[16px] px-[16px] py-[14px] border border-solid border-[color:var(--border)] rounded-[12px] bg-[var(--surface)] [@media(max-width:600px)]:items-stretch [@media(max-width:600px)]:gap-[14px] [@media(max-width:600px)]:p-[18px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
              <Link href="/student/tests" className={`${s.textLink} inline-flex min-h-[40px] items-center justify-center gap-[7px] text-[12px] font-[500] leading-[1.7] underline-offset-[4px] [&>svg]:shrink-0 motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] [@media(max-width:600px)]:mx-auto [@media(max-width:600px)]:text-[11px]`}><AppIcon name="back" width="17" height="17" />Quay lại thư viện</Link>
              <div className="min-w-0 ml-auto [@media(max-width:900px)]:ml-0 [@media(max-width:600px)]:order-first [@media(max-width:600px)]:w-full [&>p]:m-0 [&>p]:text-[color:var(--text-muted)] [&>p]:text-[12px] [&>p]:leading-[1.8] [&>p]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] [&_strong]:text-[color:var(--primary)] [&_strong]:font-[600] [&_strong]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] [&>span]:block [&>span]:mt-[5px] [&>span]:text-[10px] [&>span]:leading-[1.8]">
                <p>Chế độ đã chọn: <strong>{mode ? modeLabel(mode.mode) : "—"}</strong></p>
                {!test.active_attempt && mode?.attempts_remaining === 0 && <span className="text-[color:var(--danger)] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">Chế độ này đã hết lượt làm.</span>}
              </div>
              <button type="button" className={`${s.primaryButton} inline-flex min-h-[44px] shrink-0 items-center justify-center gap-[9px] px-[18px] py-[11px] border border-solid rounded-[8px] [border-color:color-mix(in_srgb,var(--primary)_94%,black)] bg-[color:color-mix(in_srgb,var(--primary)_94%,black)] text-[13px] font-[700] leading-[1.6] [&:hover:not(:disabled)]:border-[color:var(--primary-hover)] [&:hover:not(:disabled)]:bg-[var(--primary-hover)] disabled:opacity-[0.6] [&>svg]:shrink-0 motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] [@media(max-width:600px)]:w-full`} aria-busy={starting}
                disabled={starting || (!test.active_attempt && (!mode || mode.attempts_remaining === 0))} onClick={() => void start()}>
                {starting ? "Đang bắt đầu…" : test.active_attempt?.status === "CREATED" ? "Bắt đầu làm bài" : test.active_attempt ? "Tiếp tục làm bài" : mode?.attempts_remaining === 0 ? "Đã hết lượt làm" : "Bắt đầu làm bài"}
                {starting ? <span className={`${s.spinner} size-[17px] shrink-0 border-2 border-solid border-current [border-right-color:transparent] rounded-full`} aria-hidden="true" /> : <AppIcon name="arrow" width="18" height="18" />}
              </button>
            </div>
          </>
        )}
      </div>
    </StudentThemeShell>
  );
}
