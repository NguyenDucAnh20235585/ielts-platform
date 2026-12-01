"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { studentApi, jsonBody, errorText, StudentApiError } from "../api";
import { useResource } from "../state/use-resource";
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
  const test = resource.data;
  const mode = test?.modes.find((item) => item.mode === (selected ?? test.active_attempt?.mode)) ?? test?.modes[0];
  async function start() {
    if (!test || !mode || starting) return;
    if (test.active_attempt) { router.push("/student/attempts/" + test.active_attempt.attempt_id); return; }
    setStarting(true); setError(null);
    try {
      const data = await studentApi<StartPayload>("/api/tests/" + testId + "/attempts", { method: "POST", body: jsonBody({ mode: mode.mode }) });
      router.push("/student/attempts/" + data.attempt.id + "/prepare");
    } catch (err) {
      if (err instanceof StudentApiError && err.code === "ACTIVE_ATTEMPT_EXISTS" && typeof err.details?.attempt_id === "string") {
        router.push("/student/attempts/" + err.details.attempt_id);
      } else setError(errorText(err));
      setStarting(false);
    }
  }
  return (
    <StudentThemeShell user={user} onLogout={logout}>
      <div className={s.detail} data-quiet-detail="true">
        <nav className={s.breadcrumb} aria-label="Đường dẫn">
          <ol>
            <li><Link href="/student/tests"><AppIcon name="library" width="16" height="16" />Thư viện đề</Link></li>
            <li className={s.breadcrumbCurrent}><span aria-hidden="true">/</span><span aria-current="page" title={test?.title}>{test?.title ?? "Chi tiết đề"}</span></li>
          </ol>
        </nav>

        {resource.loading ? (
          <StudentThemeStatus loading headingAs="h1" title="Đang tải chi tiết đề…" />
        ) : resource.error ? (
          <StudentThemeStatus error headingAs="h1" title="Chưa thể mở đề" description={resource.error.message} onRetry={resource.reload} />
        ) : !test ? (
          <StudentThemeStatus headingAs="h1" title="Không tìm thấy đề" description="Bạn có thể quay lại thư viện để chọn một đề khác.">
            <Link href="/student/tests" className={s.textLink}>Quay lại thư viện<AppIcon name="arrow" width="16" height="16" /></Link>
          </StudentThemeStatus>
        ) : (
          <>
            <TestOverview test={test} mode={mode} />

            {test.active_attempt && (
              <section className={s.activeAttempt} aria-labelledby="active-attempt-heading">
                <span className={s.activeIcon}><AppIcon name="history" width="24" height="24" /></span>
                <div className={s.activeDetails}>
                  <div className={s.activeHeading}><h2 id="active-attempt-heading">Bạn có một bài chưa hoàn tất</h2><span className={s.activeBadge}>{test.active_attempt.status === "CREATED" ? "Đang chuẩn bị" : "Đang làm"}</span></div>
                  <p>Tiếp tục lần làm bài {modeLabel(test.active_attempt.mode).toLowerCase()} hiện tại để giữ tiến trình và thời gian đã bắt đầu.</p>
                </div>
                <Link className={s.primaryButton} href={"/student/attempts/" + test.active_attempt.attempt_id}>Tiếp tục ngay<AppIcon name="arrow" width="17" height="17" /></Link>
              </section>
            )}

            <section aria-labelledby="mode-heading">
              <div className={s.sectionHeading}>
                <h2 id="mode-heading">Chọn chế độ làm bài</h2>
                <p>Lựa chọn luyện tập linh hoạt hoặc thi thử có giới hạn thời gian.</p>
              </div>
              {test.modes.length ? (
                <fieldset className={s.modeFieldset} aria-labelledby="mode-heading">
                  <legend className={s.srOnly}>Chế độ làm bài</legend>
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

            <section className={s.structureCard} aria-labelledby="structure-heading">
              <div className={s.sectionHeading}><h2 id="structure-heading">Cấu trúc bài thi</h2><p>Nội dung từng phần và câu hỏi được mở khi bạn bắt đầu làm bài.</p></div>
              <ol className={s.structureGrid}>
                {Array.from({ length: test.section_count }, (_, i) => (
                  <li key={i}><span className={s.sectionNumber}>{i + 1}</span><strong>{test.type === "READING" ? "Passage" : "Section"} {i + 1}</strong><AppIcon name={test.type === "READING" ? "book" : "headphones"} width="19" height="19" /></li>
                ))}
              </ol>
            </section>

            {error && <div className={s.errorNotice} role="alert"><AppIcon name="info" width="20" height="20" /><p>{error}</p></div>}

            <div className={s.actionBar}>
              <Link href="/student/tests" className={s.textLink}><AppIcon name="back" width="17" height="17" />Quay lại thư viện</Link>
              <div className={s.selectionSummary}>
                <p>Chế độ đã chọn: <strong>{mode ? modeLabel(mode.mode) : "—"}</strong></p>
                {!test.active_attempt && mode?.attempts_remaining === 0 && <span className={s.exhausted}>Chế độ này đã hết lượt làm.</span>}
              </div>
              <button type="button" className={s.primaryButton} aria-busy={starting}
                disabled={starting || !mode || (!test.active_attempt && mode.attempts_remaining === 0)} onClick={() => void start()}>
                {starting ? "Đang chuẩn bị…" : test.active_attempt ? "Tiếp tục làm bài" : mode?.attempts_remaining === 0 ? "Đã hết lượt làm" : "Chuẩn bị làm bài"}
                {starting ? <span className={s.spinner} aria-hidden="true" /> : <AppIcon name="arrow" width="18" height="18" />}
              </button>
            </div>
          </>
        )}
      </div>
    </StudentThemeShell>
  );
}
