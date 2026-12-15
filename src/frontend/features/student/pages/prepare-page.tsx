"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppIcon } from "@/frontend/components/ui/icons";
import FoundationIcon from "@/frontend/features/foundation/foundation-icons";
import { errorText, jsonBody, studentApi } from "../api";
import { StudentThemeShell, StudentThemeStatus } from "../components/student-theme-shell";
import { durationLabel, isFinished, modeLabel, skillLabel } from "../format";
import { useStudent } from "../state/student-context";
import { useResource } from "../state/use-resource";
import type { AttemptPayload, TestDetail } from "../types";

type AudioState = { status: "loading" | "ready" | "error"; count: number };

const themeTransition = "motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]";
const panelClassName = [
  "min-w-0 rounded-[16px] border border-solid border-[color:var(--border)] bg-[var(--surface)] p-[28px]",
  "[@media(max-width:600px)]:rounded-[14px] [@media(max-width:600px)_and_(width>380px)]:p-[22px] [@media(max-width:380px)]:p-[18px]",
  themeTransition,
].join(" ");
const cardClassName = `flex min-w-0 rounded-[10px] border border-solid bg-[var(--background)] p-[16px] ${themeTransition}`;
const badgeClassName = [
  "inline-flex items-center gap-[6px] rounded-[7px] border border-solid border-[color:var(--border)] px-[10px] py-[6px] text-[11px] font-[500] leading-[1.7]",
  "[@media(max-width:600px)]:px-[8px] [@media(max-width:600px)]:py-[5px] [@media(max-width:600px)]:text-[10px]",
  themeTransition,
].join(" ");
const linkClassName = `text-[color:var(--brand-accent)]! underline-offset-[4px] [&:hover]:underline! ${themeTransition}`;
const textLinkClassName = `${linkClassName} inline-flex min-h-[36px] items-center justify-center gap-[7px] text-[12px] font-[500] leading-[1.7]`;

function Breadcrumb({ data }: { data: AttemptPayload | null }) {
  const crumbClassName = `flex min-w-0 items-center gap-[10px] text-[color:var(--text-muted)] text-[12px] leading-[1.8] [@media(max-width:600px)]:gap-[7px] [@media(max-width:600px)]:text-[10px] ${themeTransition}`;

  return (
    <nav aria-label="Đường dẫn">
      <ol className="m-0 flex min-w-0 list-none items-center gap-[10px] p-0 [@media(max-width:600px)]:gap-[7px]">
        <li className={`${crumbClassName} shrink-0`}>
          <Link href="/student/tests" className={`${linkClassName} inline-flex min-h-[32px] items-center gap-[7px]`}>
            <AppIcon name="library" width="16" height="16" />Thư viện đề
          </Link>
        </li>
        {data && (
          <li className={crumbClassName}>
            <span aria-hidden="true">/</span>
            <Link
              href={`/student/tests/${data.attempt.test_id}`}
              title={data.test_version.title}
              className={`${linkClassName} block min-w-0 truncate leading-[32px]`}
            >
              {data.test_version.title}
            </Link>
          </li>
        )}
        <li className={`${crumbClassName} shrink-0`}>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Chuẩn bị</span>
        </li>
      </ol>
    </nav>
  );
}

function TestSummary({ data, detail }: { data: AttemptPayload; detail: TestDetail | null }) {
  const { attempt, test_version: test } = data;
  const facts = [
    { label: "Kỹ năng", value: skillLabel(test.type), hint: detail ? `${detail.section_count} phần` : "Nội dung theo đề" },
    { label: "Số câu", value: `${test.question_count} câu hỏi`, hint: "Trả lời và đánh dấu xem lại" },
    {
      label: "Thời lượng",
      value: durationLabel(test.duration_seconds),
      hint: test.duration_seconds === null ? "Không giới hạn thời gian" : "Chỉ tính khi bắt đầu",
    },
    { label: "Chế độ", value: modeLabel(attempt.mode), hint: attempt.mode === "MOCK" ? "Có giới hạn thời gian" : "Theo cấu hình đề" },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-[10px] [@media(max-width:600px)]:gap-[8px]">
        <span className={`${badgeClassName} bg-[var(--secondary)] text-[color:var(--on-secondary)]`}>
          <FoundationIcon name="sliders" width="15" height="15" />Chế độ: {modeLabel(attempt.mode)}
        </span>
        <span className={`${badgeClassName} bg-[var(--surface)] text-[color:var(--text-muted)]`}>
          <AppIcon name="clock" width="15" height="15" />Chưa tính giờ
        </span>
      </div>

      <section className={panelClassName} aria-labelledby="prepare-heading">
        <div className="flex min-w-0 items-center gap-[16px] [@media(max-width:600px)]:items-start [@media(max-width:600px)_and_(width>380px)]:gap-[13px] [@media(max-width:380px)]:flex-col [@media(max-width:380px)]:gap-[14px]">
          <span
            className={[
              "grid size-[56px] shrink-0 place-items-center rounded-[13px] border border-solid border-[color:var(--border)] bg-[var(--secondary)] text-[color:var(--on-secondary)]",
              "[@media(max-width:600px)]:size-[44px] [@media(max-width:600px)]:rounded-[11px]",
              themeTransition,
            ].join(" ")}
          >
            <AppIcon name="clock" width="28" height="28" className="[@media(max-width:600px)]:size-[23px]" />
          </span>
          <div className="min-w-0">
            <span
              className={[
                "mb-[8px] block text-[color:var(--primary)] text-[10px] font-[600] tracking-[1.6px] leading-[1.8]",
                "[@media(max-width:600px)]:mb-[7px] [@media(max-width:600px)]:text-[9px] [@media(max-width:600px)]:tracking-[1px]",
                themeTransition,
              ].join(" ")}
            >
              CHUẨN BỊ LÀM BÀI
            </span>
            <h1
              id="prepare-heading"
              className={[
                "m-0 text-[clamp(26px,2.7vw,32px)] font-[700] tracking-[-0.7px] leading-[1.45] [overflow-wrap:anywhere]",
                "[@media(max-width:600px)]:tracking-[-0.5px] [@media(max-width:600px)_and_(width>380px)]:text-[25px] [@media(max-width:380px)]:text-[24px]",
              ].join(" ")}
            >
              Sẵn sàng bắt đầu bài làm?
            </h1>
          </div>
        </div>
        <p className={`mt-[18px] mb-0 text-[color:var(--text-muted)] text-[13px] leading-[1.9] [overflow-wrap:anywhere] [@media(max-width:600px)]:text-[12px] ${themeTransition}`}>
          {test.title}
        </p>
        <dl className="mt-[24px] mb-0 grid grid-cols-4 gap-[14px] [@media(max-width:900px)]:grid-cols-2 [@media(max-width:600px)]:mt-[20px] [@media(max-width:600px)]:gap-[10px]">
          {facts.map((fact) => (
            <div
              key={fact.label}
              className={[
                cardClassName,
                "flex-col gap-[8px] border-[color:var(--border)] [@media(max-width:600px)]:gap-[6px]",
                "[@media(max-width:600px)_and_(width>380px)]:p-[13px] [@media(max-width:380px)]:p-[11px]",
              ].join(" ")}
            >
              <dt className={`text-[color:var(--text-muted)] text-[10px] leading-[1.8] ${themeTransition}`}>{fact.label}</dt>
              <dd className="m-0 text-[16px] font-[600] leading-[1.7] [overflow-wrap:anywhere] [@media(max-width:600px)_and_(width>380px)]:text-[14px] [@media(max-width:380px)]:text-[13px]">
                {fact.value}
              </dd>
              <dd className={`m-0 text-[color:var(--text-muted)] text-[10px] leading-[1.8] [overflow-wrap:anywhere] [@media(max-width:600px)]:text-[9px] ${themeTransition}`}>
                {fact.hint}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}

function SectionHeading({ id, icon, title }: { id: string; icon: "info" | "cloud"; title: string }) {
  return (
    <div className="mb-[20px] flex items-start gap-[9px] [@media(max-width:600px)]:mb-[18px] [@media(max-width:600px)]:gap-[8px]">
      <AppIcon name={icon} width="21" height="21" className={`mt-[4px] text-[color:var(--primary)] [@media(max-width:600px)]:size-[19px] ${themeTransition}`} />
      <h2 id={id} className="m-0 text-[18px] font-[600] tracking-[-0.3px] leading-[1.6] [@media(max-width:600px)]:text-[16px]">
        {title}
      </h2>
    </div>
  );
}

function Instructions() {
  const instructions = [
    { id: 1, text: "Đọc kỹ hướng dẫn và giới hạn từ của từng nhóm câu hỏi. Câu trả lời vượt giới hạn vẫn được lưu nhưng có thể không được tính điểm." },
    { id: 2, text: <>Đáp án được tự lưu. Theo dõi trạng thái <strong>Đã lưu</strong> hoặc <strong>Chờ đồng bộ</strong> trong khi làm bài.</> },
    { id: 3, text: <>Dùng <strong>Đánh dấu xem lại</strong> và bảng số câu để rà soát trước khi nộp. Tải lại trang không bắt đầu lại thời gian.</> },
  ];

  return (
    <section className={panelClassName} aria-labelledby="instructions-heading">
      <SectionHeading id="instructions-heading" icon="info" title="Quy định và hướng dẫn làm bài" />
      <ol className="m-0 grid list-none gap-[12px] p-0" role="list">
        {instructions.map(({ id, text }) => (
          <li
            key={id}
            className={[
              cardClassName,
              "items-start gap-[14px] border-[color:var(--border)] [@media(max-width:600px)]:gap-[10px]",
              "[@media(max-width:600px)_and_(width>380px)]:p-[14px] [@media(max-width:380px)]:p-[12px]",
            ].join(" ")}
          >
            <span
              aria-hidden="true"
              className={[
                "mt-[1px] grid size-[27px] shrink-0 place-items-center rounded-full border border-solid border-[color:var(--primary)] bg-[var(--primary)]",
                "text-[color:var(--on-primary)] text-[11px] font-[600] [@media(max-width:600px)]:size-[24px] [@media(max-width:600px)]:text-[10px]",
                themeTransition,
              ].join(" ")}
            >
              {id}
            </span>
            <p className={`m-0 text-[color:var(--text-muted)] text-[12px] leading-[1.9] [@media(max-width:600px)]:text-[11px] [&_strong]:text-[color:var(--text)] [&_strong]:font-[600] ${themeTransition}`}>
              {text}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Spinner() {
  return <span aria-hidden="true" className="size-[17px] shrink-0 rounded-full border-2 border-solid border-current border-r-transparent motion-safe:animate-spin motion-safe:[animation-duration:800ms]" />;
}

function PrepareError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className={[
        "flex min-w-0 items-start gap-[10px] rounded-[12px] border border-solid border-[color:var(--danger)] bg-[var(--danger-surface)]",
        "px-[18px] py-[16px] text-[color:var(--danger)] [@media(max-width:600px)]:p-[14px]",
        onRetry ? "mt-[18px]" : "",
        themeTransition,
      ].join(" ")}
    >
      <AppIcon name="info" width="20" height="20" className="mt-[2px]" />
      <div className="min-w-0">
        <p className="m-0 text-[12px] leading-[1.9] [overflow-wrap:anywhere] [@media(max-width:600px)]:text-[11px]">{message}</p>
        {onRetry && (
          <button
            type="button"
            className={[
              "mt-[12px] inline-flex min-h-[36px] items-center justify-center gap-[7px] rounded-[7px] border border-solid border-[color:var(--control-border)]",
              "bg-[var(--surface)] px-[12px] py-[8px] text-[color:var(--brand-accent)] text-[11px]! font-[500]! leading-[1.6]!",
              "[&:hover]:border-[color:var(--brand-accent)] [&:hover]:bg-[var(--surface-hover)]",
              themeTransition,
            ].join(" ")}
            onClick={onRetry}
            aria-label="Tải lại tài nguyên audio"
          >
            <AppIcon name="replay" width="15" height="15" />Tải lại audio
          </button>
        )}
      </div>
    </div>
  );
}

const checkIconColors = {
  ready: "border-[color:var(--primary)] bg-[var(--primary)] text-[color:var(--on-primary)]",
  loading: "border-[color:var(--border)] bg-[var(--secondary)] text-[color:var(--on-secondary)]",
  error: "border-[color:var(--danger)] bg-[var(--danger-surface)] text-[color:var(--danger)]",
};

function ResourceCheck({ title, description, status }: {
  title: string;
  description: string;
  status?: AudioState["status"];
}) {
  const failed = status === "error";

  return (
    <div
      className={[
        cardClassName,
        "items-start gap-[10px] [@media(max-width:900px)]:items-center [@media(max-width:600px)]:p-[14px]",
        failed ? "border-[color:var(--danger)]" : "border-[color:var(--border)]",
      ].join(" ")}
    >
      <span className={`grid size-[32px] shrink-0 place-items-center rounded-full border border-solid ${checkIconColors[status ?? "ready"]} ${themeTransition}`}>
        {status === "loading" ? <Spinner /> : <AppIcon name={failed ? "info" : "check"} width="17" height="17" />}
      </span>
      <div className="min-w-0 flex-wrap items-baseline justify-between gap-x-[16px] gap-y-[4px] [@media(max-width:900px)]:flex [@media(max-width:900px)]:flex-1">
        <h3 className="m-0 text-[12px] font-[600] leading-[1.8] [@media(max-width:600px)]:text-[11px]">{title}</h3>
        <p
          role={status ? "status" : undefined}
          className={[
            "mt-[5px] mb-0 text-[10px] leading-[1.8] [overflow-wrap:anywhere] [@media(max-width:900px)]:mt-0",
            failed ? "text-[color:var(--danger)]" : "text-[color:var(--text-muted)]",
            themeTransition,
          ].join(" ")}
        >
          {description}
        </p>
      </div>
    </div>
  );
}

function ReadinessPanel({ data, audio, onRetry }: { data: AttemptPayload; audio: AudioState; onRetry: () => void }) {
  const listening = data.test_version.type === "LISTENING";
  const descriptions = {
    ready: "Đã sẵn sàng",
    error: "Chưa tải được",
    loading: listening ? `${audio.count}/${data.preload?.audio.length ?? 0} audio đã tải` : "Đang chuẩn bị…",
  };

  return (
    <section className={panelClassName} aria-labelledby="readiness-heading">
      <SectionHeading id="readiness-heading" icon="cloud" title="Kiểm tra tài nguyên" />
      <div className="grid grid-cols-3 gap-[14px] [@media(max-width:900px)]:grid-cols-1 [@media(max-width:900px)]:gap-[10px]">
        <ResourceCheck title="Thông tin đề" description="Đã sẵn sàng" />
        <ResourceCheck title="Chế độ làm bài" description={modeLabel(data.attempt.mode)} />
        <ResourceCheck
          title={listening ? "Tài nguyên audio" : "Chuẩn bị bài"}
          status={audio.status}
          description={descriptions[audio.status]}
        />
      </div>
      {audio.status === "error" && (
        <PrepareError message="Không thể tải audio cần thiết. Kiểm tra kết nối hoặc quay lại chọn bài khác." onRetry={onRetry} />
      )}
    </section>
  );
}

const startNotes = {
  error: "Hãy tải lại audio trước khi bắt đầu.",
  loading: "Vui lòng chờ tài nguyên sẵn sàng.",
  ready: "Bài làm chỉ bắt đầu khi bạn nhấn “Bắt đầu làm bài”.",
};

function StartActions({ testId, status, starting, onStart }: {
  testId: string;
  status: AudioState["status"];
  starting: boolean;
  onStart: () => void;
}) {
  return (
    <div
      className={[
        "sticky bottom-[16px] z-[2] grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[18px] rounded-[12px]",
        "border border-solid border-[color:var(--border)] bg-[var(--surface)] px-[22px] py-[18px]",
        "[@media(max-width:600px)]:static [@media(max-width:600px)]:grid-cols-1 [@media(max-width:600px)]:gap-[16px] [@media(max-width:600px)]:px-[18px]",
        "[@media(max-height:600px)]:static",
        themeTransition,
      ].join(" ")}
    >
      <div className="min-w-0">
        <Link className={textLinkClassName} href={`/student/tests/${testId}`}>
          <AppIcon name="back" width="17" height="17" />Quay lại chi tiết đề
        </Link>
        <p id="prepare-start-note" className={`mt-[4px] mb-0 text-[color:var(--text-muted)] text-[10px] leading-[1.9] ${themeTransition}`}>
          {startNotes[status]}
        </p>
      </div>
      <button
        className={[
          "inline-flex min-h-[46px] items-center justify-center gap-[10px] rounded-[8px] border border-solid border-[color:var(--primary)]",
          "bg-[var(--primary)] px-[20px] py-[12px] text-[color:var(--on-primary)] text-[12px]! font-[600]! leading-[1.6]!",
          "[&:enabled:hover]:border-[color:var(--primary-hover)] [&:enabled:hover]:bg-[var(--primary-hover)]",
          "disabled:cursor-not-allowed! disabled:opacity-60 [@media(max-width:600px)]:w-full",
          themeTransition,
        ].join(" ")}
        type="button"
        aria-busy={starting}
        aria-describedby="prepare-start-note"
        disabled={status !== "ready" || starting}
        onClick={onStart}
      >
        {starting ? "Đang bắt đầu…" : "Bắt đầu làm bài"}
        {starting ? <Spinner /> : <AppIcon name="arrow" width="18" height="18" />}
      </button>
    </div>
  );
}

export function PreparePage({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const { user, logout } = useStudent();
  const resource = useResource<AttemptPayload>("/api/attempts/" + encodeURIComponent(attemptId));
  const data = resource.data;
  const detail = useResource<TestDetail>(data ? "/api/tests/" + data.attempt.test_id : null);
  const [audio, setAudio] = useState<AudioState>({ status: "loading", count: 0 });
  const [audioRevision, setAudioRevision] = useState(0);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!data) return;
    if (isFinished(data.attempt.status)) router.replace("/student/attempts/" + attemptId + "/result");
    else if (data.attempt.status === "IN_PROGRESS") router.replace("/student/attempts/" + attemptId);
  }, [data, router, attemptId]);
  useEffect(() => {
    if (!data || data.attempt.status !== "CREATED") return;
    let active = true;
    const players: HTMLAudioElement[] = [];
    const timers: number[] = [];
    let loaded = 0;
    const sources = data.preload?.audio ?? [];
    void Promise.resolve().then(() => {
      if (!active) return;
      if (data.test_version.type === "READING") { setAudio({ status: "ready", count: 0 }); return; }
      if (!sources.length) { setAudio({ status: "error", count: 0 }); return; }
      setAudio({ status: "loading", count: 0 });
      for (const source of sources) {
        const player = new Audio();
        players.push(player);
        player.preload = "auto";
        let done = false;
        const finish = (success: boolean) => {
          if (done || !active) return;
          done = true;
          window.clearTimeout(timeout);
          if (!success) { setAudio({ status: "error", count: loaded }); return; }
          loaded += 1;
          setAudio((current) => current.status === "error" ? current : { status: loaded === sources.length ? "ready" : "loading", count: loaded });
        };
        const timeout = window.setTimeout(() => finish(false), 30000);
        timers.push(timeout);
        player.oncanplay = () => finish(true);
        player.onerror = () => finish(false);
        player.src = source.url;
        player.load();
      }
    });
    return () => {
      active = false;
      timers.forEach(window.clearTimeout);
      players.forEach((player) => { player.oncanplay = null; player.onerror = null; player.removeAttribute("src"); player.load(); });
    };
  }, [data, audioRevision]);
  async function begin() {
    if (!data || audio.status !== "ready" || starting) return;
    setStarting(true); setError(null);
    try {
      await studentApi<AttemptPayload>("/api/attempts/" + attemptId + "/begin", { method: "POST", body: jsonBody({}) });
      router.push("/student/attempts/" + attemptId + (data.test_version.type === "LISTENING" ? "?start=1" : ""));
    } catch (err) { setError(errorText(err)); setStarting(false); }
  }
  return (
    <StudentThemeShell user={user} onLogout={logout}>
      <div
        className={[
          "mx-auto flex w-[min(1000px,100%)] min-w-0 flex-col gap-[24px] text-[color:var(--text)] text-[14px] leading-[1.6]",
          "[@media(max-width:600px)]:gap-[22px] [&_svg]:shrink-0",
          themeTransition,
        ].join(" ")}
      >
        <Breadcrumb data={data} />

        {resource.loading ? (
          <StudentThemeStatus loading headingAs="h1" title="Đang chuẩn bị bài…" />
        ) : resource.error ? (
          <StudentThemeStatus error headingAs="h1" title="Chưa thể chuẩn bị bài" description={resource.error.message} onRetry={resource.reload} />
        ) : !data ? (
          <StudentThemeStatus headingAs="h1" title="Không tìm thấy bài làm" description="Bạn có thể quay lại thư viện để chọn một đề khác.">
            <Link href="/student/tests" className={textLinkClassName}>Quay lại thư viện<AppIcon name="arrow" width="16" height="16" /></Link>
          </StudentThemeStatus>
        ) : isFinished(data.attempt.status) || data.attempt.status === "IN_PROGRESS" ? (
          <StudentThemeStatus loading headingAs="h1" title={isFinished(data.attempt.status) ? "Đang mở kết quả bài làm…" : "Đang tiếp tục bài làm…"} />
        ) : (
          <>
            <TestSummary data={data} detail={detail.data} />
            <Instructions />
            <ReadinessPanel data={data} audio={audio} onRetry={() => setAudioRevision((n) => n + 1)} />
            {error && <PrepareError message={error} />}
            <StartActions testId={data.attempt.test_id} status={audio.status} starting={starting} onStart={() => void begin()} />

            <div
              className={[
                "flex flex-wrap items-center justify-between gap-x-[18px] gap-y-[10px] text-[color:var(--text-muted)] text-[10px] leading-[1.9]",
                "[@media(max-width:600px)]:text-[9px]",
                themeTransition,
              ].join(" ")}
            >
              <span className="inline-flex min-w-0 items-start gap-[7px]">
                <AppIcon name="shield" width="15" height="15" className={`mt-[2px] text-[color:var(--primary)] ${themeTransition}`} />
                Thời gian và kết quả được xác nhận bởi hệ thống
              </span>
              <span className="min-w-0">Phiên bản đề {data.test_version.version_number}</span>
            </div>
          </>
        )}
      </div>
    </StudentThemeShell>
  );
}
