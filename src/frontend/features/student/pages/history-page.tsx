"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { AppIcon } from "@/frontend/components/ui/icons";
import FoundationIcon from "@/frontend/features/foundation/foundation-icons";
import { StudentThemeShell, StudentThemeStatus } from "../components/student-theme-shell";
import { dateLabel, durationLabel, isFinished, modeLabel, skillLabel, statusLabel } from "../format";
import { useStudent } from "../state/student-context";
import { useResource } from "../state/use-resource";
import type { HistoryItem, Paginated, TestSummary } from "../types";

const themeTransition = "motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]";
const focusRing = "focus-visible:[outline:3px_solid_var(--brand-accent)] focus-visible:[outline-offset:5px]";
const cardClassName = `min-w-0 border border-solid border-[color:var(--border)] bg-[var(--surface)] ${themeTransition}`;
const buttonClassName = `inline-flex items-center justify-center border border-solid ${themeTransition}`;
const primaryColors = [
  "border-[color:var(--primary)] bg-[var(--primary)] text-[color:var(--on-primary)]!",
  "[&:hover]:border-[color:var(--primary-hover)] [&:hover]:bg-[var(--primary-hover)]",
].join(" ");
const secondaryColors = [
  "border-[color:var(--control-border)] bg-[var(--surface)]",
  "[&:hover]:border-[color:var(--brand-accent)] [&:hover]:bg-[var(--surface-hover)]",
].join(" ");
const actionClassName = `${buttonClassName} min-h-[44px] gap-[9px] rounded-[8px] py-[11px] text-[12px]! leading-[1.6]!`;
const primaryButtonClassName = `${actionClassName} ${primaryColors} px-[18px] font-[600]!`;
const secondaryButtonClassName = `${actionClassName} ${secondaryColors} px-[16px] text-[color:var(--text)]! font-[500]! [&:hover]:text-[color:var(--brand-accent)]!`;
const filterButtonClassName = `${buttonClassName} ${secondaryColors} min-h-[34px] rounded-[6px] py-[6px] text-[color:var(--brand-accent)] font-[500]! leading-[1.8]!`;

function HistoryHeader({ filtered, total }: { filtered: boolean; total?: number }) {
  return (
    <section
      aria-labelledby="history-heading"
      className={[
        cardClassName,
        "flex items-center justify-between gap-[32px] rounded-[18px] p-[30px]",
        "[@media(max-width:1100px)_and_(width>600px)]:p-[26px]",
        "[@media(max-width:700px)]:flex-col [@media(max-width:700px)]:items-stretch [@media(max-width:700px)]:gap-[22px]",
        "[@media(max-width:600px)]:rounded-[14px] [@media(max-width:600px)_and_(width>380px)]:p-[22px] [@media(max-width:380px)]:p-[20px]",
      ].join(" ")}
    >
      <div className="min-w-0">
        <span className="block text-[color:var(--primary)] text-[10px] font-[500] tracking-[1.6px] leading-[1.8] [@media(max-width:600px)]:text-[9px] [@media(max-width:600px)]:tracking-[1.3px]">
          TIẾN TRÌNH CỦA BẠN
        </span>
        <h1 id="history-heading" className="mt-[11px] mb-[12px] text-[clamp(28px,3.2vw,38px)] font-[700] tracking-[-0.8px] leading-[1.45] [@media(max-width:600px)]:tracking-[-0.5px]">
          Lịch sử làm bài
        </h1>
        <p className="m-0 max-w-[620px] text-[color:var(--text-muted)] text-[13px] leading-[1.9] [@media(max-width:600px)]:text-[12px]">
          Xem lại các lần luyện tập, kết quả và tiếp tục bài chưa hoàn tất.
        </p>
      </div>
      <div
        className={[
          "flex min-w-[215px] shrink-0 items-center gap-[14px] rounded-[12px] border border-solid border-[color:var(--border)] bg-[var(--background)] p-[20px]",
          "[@media(max-width:1100px)_and_(width>700px)]:min-w-[200px] [@media(max-width:700px)]:min-w-0",
          "[@media(max-width:1100px)_and_(width>600px)]:p-[18px] [@media(max-width:600px)]:gap-[12px]",
          "[@media(max-width:600px)_and_(width>380px)]:p-[14px] [@media(max-width:380px)]:p-[12px]",
          themeTransition,
        ].join(" ")}
      >
        <span
          className={[
            "grid size-[46px] shrink-0 place-items-center rounded-[11px] bg-[var(--secondary)] text-[color:var(--primary)]",
            "[@media(max-width:600px)]:rounded-[9px] [@media(max-width:600px)_and_(width>380px)]:size-[40px]",
            "[@media(max-width:380px)]:size-[34px] [@media(max-width:380px)]:[&_svg]:size-[21px]",
            themeTransition,
          ].join(" ")}
        >
          <AppIcon name="history" width="25" height="25" />
        </span>
        <div className="min-w-0 items-center justify-between gap-[16px] [@media(max-width:700px)]:flex [@media(max-width:700px)]:flex-1 [@media(max-width:380px)]:gap-[10px]">
          <span className="block text-[color:var(--text-muted)] text-[10px] leading-[1.8] [@media(max-width:600px)]:text-[9px]">
            {filtered ? "Lần làm phù hợp" : "Tổng lần làm bài"}
          </span>
          <strong
            className={[
              "mt-[3px] block text-[color:var(--primary)] text-[31px] font-[600] leading-[1.4] tabular-nums [overflow-wrap:anywhere]",
              "[@media(max-width:700px)]:mt-0 [@media(max-width:700px)_and_(width>600px)]:text-[28px]",
              "[@media(max-width:600px)_and_(width>380px)]:text-[26px] [@media(max-width:380px)]:text-[24px]",
            ].join(" ")}
          >
            {total ?? "—"}<small className="ml-[7px] text-[color:var(--text-muted)] text-[11px] font-[400] [@media(max-width:600px)]:text-[10px]">lần</small>
          </strong>
        </div>
      </div>
    </section>
  );
}

function HistorySelect({ id, label, value, onChange, loading, children }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  loading?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-[8px]">
      <label htmlFor={id} className="text-[color:var(--text-muted)] text-[11px] font-[500] leading-[1.8]">{label}</label>
      <select
        id={id}
        value={value}
        aria-busy={loading}
        onChange={(event) => onChange(event.target.value)}
        className={[
          "min-h-[46px] w-full min-w-0 rounded-[8px] border border-solid border-[color:var(--control-border)] bg-[var(--background)] px-[14px] py-[11px]",
          "text-[color:var(--text)] text-[12px]! leading-[1.8]! [@media(max-width:600px)]:min-h-[44px]",
          "[&:hover]:border-[color:var(--brand-accent)] focus:border-[color:var(--brand-accent)] focus:bg-[var(--surface)]",
          focusRing,
          themeTransition,
        ].join(" ")}
      >
        {children}
      </select>
    </div>
  );
}

function TestListNotice({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="status"
      className={[
        "mt-[18px] flex min-w-0 flex-wrap items-center gap-[10px] rounded-[9px] border border-solid border-[color:var(--border)]",
        "bg-[var(--secondary)] px-[15px] py-[13px] text-[color:var(--on-secondary)] [@media(max-width:600px)]:items-start [@media(max-width:600px)]:p-[12px]",
        themeTransition,
      ].join(" ")}
    >
      <AppIcon name="info" width="18" height="18" className="[@media(max-width:600px)]:mt-[3px]" />
      <p className="m-0 min-w-0 flex-[1_1_280px] text-[11px] leading-[1.9] [@media(max-width:600px)]:basis-[calc(100%_-_28px)]">
        Chưa thể tải danh sách đề để lọc. Bạn vẫn có thể xem lịch sử và lọc theo trạng thái.
      </p>
      <button type="button" onClick={onRetry} className={`${filterButtonClassName} gap-[7px] px-[9px] text-[10px]! [@media(max-width:600px)]:ml-[28px]`}>
        <AppIcon name="replay" width="15" height="15" />Tải lại danh sách đề
      </button>
    </div>
  );
}

export function HistoryPage({ initialTestId = "" }: { initialTestId?: string }) {
  const { user, logout } = useStudent();
  const [status, setStatus] = useState("");
  const [testId, setTestId] = useState(initialTestId);
  const [page, setPage] = useState(1);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const params = new URLSearchParams({ page: String(page), limit: "10" });
  if (status) params.set("status", status);
  if (testId) params.set("test_id", testId);
  const resource = useResource<Paginated<HistoryItem>>("/api/attempts?" + params.toString());
  const tests = useResource<Paginated<TestSummary>>("/api/tests?limit=100");
  const hasFilters = Boolean(status || testId);

  function clearFilters() {
    setStatus("");
    setTestId("");
    setPage(1);
  }

  function changePage(nextPage: number) {
    setPage(nextPage);
    resultsHeading.current?.focus();
  }

  return (
    <StudentThemeShell user={user} onLogout={logout}>
      <div className="flex min-w-0 flex-col gap-[28px] text-[color:var(--text)] [@media(max-width:600px)]:gap-[24px] [&_svg]:shrink-0">
        <HistoryHeader filtered={hasFilters} total={resource.data?.pagination.total} />

        <section
          aria-labelledby="history-filters-heading"
          className={[
            cardClassName,
            "rounded-[16px] p-[24px] [@media(max-width:600px)]:rounded-[14px]",
            "[@media(max-width:600px)_and_(width>380px)]:p-[20px] [@media(max-width:380px)]:p-[18px]",
          ].join(" ")}
        >
          <div className="mb-[22px] flex flex-wrap items-center justify-between gap-[12px] [@media(max-width:600px)]:mb-[18px] [@media(max-width:600px)]:gap-[10px] [@media(max-width:380px)]:flex-col [@media(max-width:380px)]:items-start">
            <h2 id="history-filters-heading" className="m-0 inline-flex items-center gap-[9px] text-[16px] font-[600] leading-[1.7] [@media(max-width:600px)]:text-[15px]">
              <FoundationIcon name="sliders" width="19" height="19" className="text-[color:var(--primary)]" />
              Bộ lọc lịch sử
            </h2>
            {hasFilters && (
              <button
                type="button"
                className={`${filterButtonClassName} gap-[6px] px-[10px] text-[11px]! [@media(max-width:600px)]:px-[8px] [@media(max-width:600px)]:text-[10px]!`}
                onClick={clearFilters}
              >
                <AppIcon name="close" width="15" height="15" />Xóa bộ lọc
              </button>
            )}
          </div>
          <div className="grid grid-cols-[minmax(180px,1fr)_minmax(0,2fr)] gap-[20px] [@media(max-width:700px)]:grid-cols-1 [@media(max-width:700px)]:gap-[18px]">
            <HistorySelect
              id="history-status"
              label="Trạng thái"
              value={status}
              onChange={(value) => { setStatus(value); setPage(1); }}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="CREATED">Đang chuẩn bị</option>
              <option value="IN_PROGRESS">Đang làm</option>
              <option value="SUBMITTED">Đã nộp</option>
              <option value="AUTO_SUBMITTED">Tự động nộp</option>
            </HistorySelect>
            <HistorySelect
              id="history-test"
              label="Đề thi"
              value={testId}
              loading={tests.loading}
              onChange={(value) => { setTestId(value); setPage(1); }}
            >
              <option value="">Tất cả đề</option>
              {testId && !tests.data?.items.some((test) => test.id === testId) && (
                <option value={testId}>
                  {resource.data?.items.find((item) => item.test.id === testId)?.test.title || "Đề đã chọn"}
                </option>
              )}
              {tests.data?.items.map((test) => <option key={test.id} value={test.id}>{test.title}</option>)}
            </HistorySelect>
          </div>
          {tests.error && <TestListNotice onRetry={tests.reload} />}
        </section>

        <section className="min-w-0" aria-labelledby="history-results-heading" aria-busy={resource.loading}>
          <div className="mb-[20px] flex flex-wrap items-center justify-between gap-[12px] [@media(max-width:600px)]:mb-[18px]">
            <h2
              id="history-results-heading"
              ref={resultsHeading}
              tabIndex={-1}
              className={`m-0 rounded-[4px] text-[20px] font-[600] tracking-[-0.3px] leading-[1.6] [@media(max-width:600px)]:text-[18px] ${focusRing}`}
            >
              Các lần làm bài
            </h2>
            <p role="status" className="m-0 text-[color:var(--text-muted)] text-[12px] leading-[1.8] [@media(max-width:600px)]:text-[11px]">
              {resource.loading ? "Đang tải lịch sử…" : resource.error ? "Chưa thể tải lịch sử" : `${resource.data?.pagination.total ?? 0} lần làm bài${hasFilters ? " phù hợp" : ""}`}
            </p>
          </div>
          {resource.loading ? (
            <StudentThemeStatus loading title="Đang tải lịch sử làm bài…" />
          ) : resource.error ? (
            <StudentThemeStatus error title="Chưa thể tải lịch sử" description={resource.error.message} onRetry={resource.reload} />
          ) : !resource.data?.items.length ? (
            <StudentThemeStatus
              icon={hasFilters ? "search" : "history"}
              title={hasFilters ? "Chưa có lần làm bài phù hợp" : "Bạn chưa có lịch sử làm bài"}
              description={hasFilters ? "Thử bỏ bộ lọc hoặc chọn một đề mới để bắt đầu." : "Chọn một đề Reading hoặc Listening để bắt đầu buổi luyện tập đầu tiên."}
            >
              <div className="mt-[4px] flex flex-wrap items-center justify-center gap-[12px] [@media(max-width:600px)]:w-full [@media(max-width:600px)]:flex-col [@media(max-width:600px)]:items-stretch">
                {hasFilters && (
                  <button type="button" className={secondaryButtonClassName} onClick={clearFilters}>
                    Xóa bộ lọc<AppIcon name="close" width="15" height="15" />
                  </button>
                )}
                <Link href="/student/tests" className={primaryButtonClassName}>
                  Đến thư viện<AppIcon name="arrow" width="17" height="17" />
                </Link>
              </div>
            </StudentThemeStatus>
          ) : (
            <>
              <HistoryTable items={resource.data.items} />
              <div className="hidden grid-cols-2 gap-[20px] [@media(max-width:1023px)]:grid [@media(max-width:700px)]:grid-cols-1 [@media(max-width:700px)]:gap-[18px]">
                {resource.data.items.map((item) => <HistoryCard key={item.id} item={item} />)}
              </div>
              <HistoryPagination pagination={resource.data.pagination} onPage={changePage} />
            </>
          )}
        </section>
      </div>
    </StudentThemeShell>
  );
}

function scoreLabel(item: HistoryItem) {
  return item.raw_score === null ? "—" : item.raw_score + " / " + (item.max_score ?? "—");
}

function HistoryDate({ item, className }: { item: HistoryItem; className?: string }) {
  const date = item.submitted_at ?? item.started_at;
  return date ? <time className={className} dateTime={date}>{dateLabel(date)}</time> : <span className={className}>—</span>;
}

const statusVariants = {
  CREATED: { icon: "questions", colors: "border-[color:var(--border)] bg-[var(--background)] text-[color:var(--text-muted)]" },
  IN_PROGRESS: { icon: "clock", colors: "border-[color:var(--primary)] bg-[var(--secondary)] text-[color:var(--on-secondary)]" },
  SUBMITTED: { icon: "check", colors: "border-[color:var(--border)] bg-[var(--secondary)] text-[color:var(--on-secondary)]" },
  AUTO_SUBMITTED: { icon: "shield", colors: "border-[color:var(--border)] bg-[var(--surface-hover)] text-[color:var(--text)]" },
} as const;

function HistoryStatus({ status }: { status: HistoryItem["status"] }) {
  const { icon, colors } = statusVariants[status];
  return (
    <span
      data-status={status}
      className={[
        "inline-flex items-center gap-[5px] rounded-[6px] border border-solid px-[8px] py-[4px] text-[10px] font-[500] leading-[1.8] whitespace-nowrap",
        "[@media(max-width:380px)]:gap-[4px] [@media(max-width:380px)]:px-[7px] [@media(max-width:380px)]:text-[9px]",
        colors,
        themeTransition,
      ].join(" ")}
    >
      <AppIcon name={icon} width="13" height="13" />
      {statusLabel(status)}
    </span>
  );
}

function HistoryAction({ item, compact = false }: { item: HistoryItem; compact?: boolean }) {
  const finished = isFinished(item.status);
  const label = finished ? "Xem kết quả" : "Tiếp tục làm bài";
  const shortLabel = finished ? "Kết quả" : "Tiếp tục";
  const iconSize = compact ? 15 : 17;
  const className = compact
    ? [
        buttonClassName,
        "min-h-[36px] gap-[6px] rounded-[7px] px-[10px] py-[8px] text-[10px] font-[500] leading-[1.7] whitespace-nowrap",
        finished ? `${secondaryColors} text-[color:var(--brand-accent)]!` : primaryColors,
      ].join(" ")
    : `mt-auto w-full ${finished ? secondaryButtonClassName : primaryButtonClassName}`;

  return (
    <Link
      className={className}
      href={`/student/attempts/${item.id}${finished ? "/result" : ""}`}
      aria-label={`${label} ${item.test.title}`}
    >
      {compact ? shortLabel : label}
      <AppIcon name="arrow" width={iconSize} height={iconSize} />
    </Link>
  );
}

const columnClassName = [
  "border-b border-solid border-[color:var(--border)] bg-[var(--surface-hover)] px-[14px] py-[15px]",
  "text-left text-[color:var(--text-muted)] text-[10px] font-[500] whitespace-nowrap",
  themeTransition,
].join(" ");

function HistoryTable({ items }: { items: HistoryItem[] }) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Bảng lịch sử làm bài"
      className={[
        cardClassName,
        focusRing,
        "overflow-x-auto rounded-[14px] [scrollbar-width:thin] [scrollbar-color:var(--control-border)_var(--surface)] [@media(max-width:1023px)]:hidden",
      ].join(" ")}
    >
      <table className="w-full min-w-[1080px] border-collapse text-[12px] leading-[1.8]">
        <caption className="sr-only">Các lần làm bài, điểm số và trạng thái. Mỗi dòng có liên kết xem kết quả hoặc tiếp tục làm bài.</caption>
        <thead>
          <tr>
            {["Đề thi", "Chế độ", "Thời điểm", "Trạng thái", "Điểm", "Band", "Thời gian"].map((label) => (
              <th key={label} scope="col" className={columnClassName}>{label}</th>
            ))}
            <th scope="col" className={columnClassName}><span className="sr-only">Thao tác</span></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              key={item.id}
              className={[
                "border-b border-solid border-[color:var(--border)] last:border-b-0 [&:hover]:bg-[var(--surface-hover)]",
                "*:px-[14px] *:py-[18px] *:text-left *:align-middle *:font-[400]",
                themeTransition,
              ].join(" ")}
            >
              <th scope="row">
                <div className="flex min-w-[210px] items-start gap-[11px]">
                  <span className={`grid size-[36px] shrink-0 place-items-center rounded-[9px] border border-solid border-[color:var(--border)] bg-[var(--secondary)] text-[color:var(--primary)] ${themeTransition}`}>
                    <AppIcon name={item.test.type === "READING" ? "book" : "headphones"} width="20" height="20" />
                  </span>
                  <div className="min-w-0 max-w-[260px]">
                    <strong className="block font-[600] [overflow-wrap:anywhere]" title={item.test.title}>{item.test.title}</strong>
                    <span className="mt-[5px] flex flex-wrap items-baseline gap-x-[5px] gap-y-[3px] text-[color:var(--text-muted)] text-[9px] leading-[1.8]">
                      <span className="[font-family:var(--serif)] text-[color:var(--primary)] text-[13px] font-[700]">{skillLabel(item.test.type)}</span>
                      <span>· Phiên bản {item.version_number}</span>
                    </span>
                  </div>
                </div>
              </th>
              <td>
                <span className={`inline-flex rounded-[5px] border border-solid border-[color:var(--border)] bg-[var(--background)] px-[7px] py-[3px] text-[color:var(--text-muted)] text-[10px] leading-[1.8] whitespace-nowrap ${themeTransition}`}>
                  {modeLabel(item.mode)}
                </span>
              </td>
              <td><HistoryDate item={item} className="block w-[142px] text-[color:var(--text-muted)] text-[11px] leading-[1.9]" /></td>
              <td><HistoryStatus status={item.status} /></td>
              <td><strong className="font-[600] whitespace-nowrap tabular-nums">{scoreLabel(item)}</strong></td>
              <td><strong className="text-[color:var(--primary)] text-[15px] font-[600] whitespace-nowrap tabular-nums">{item.band_score?.toFixed(1) ?? "—"}</strong></td>
              <td>
                <span className="text-[color:var(--text-muted)] text-[11px] whitespace-nowrap">
                  {item.time_taken_seconds === null ? "—" : durationLabel(item.time_taken_seconds)}
                </span>
              </td>
              <td><HistoryAction item={item} compact /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HistoryCard({ item }: { item: HistoryItem }) {
  const titleId = `history-title-${item.id}`;
  const stats = [
    { label: "Điểm", value: scoreLabel(item) },
    { label: "Band", value: item.band_score?.toFixed(1) ?? "—", accent: true },
    { label: "Thời gian", value: item.time_taken_seconds === null ? "Chưa hoàn tất" : durationLabel(item.time_taken_seconds) },
  ];

  return (
    <article aria-labelledby={titleId} className={`${cardClassName} flex flex-col rounded-[14px] p-[22px] [@media(max-width:380px)]:p-[20px]`}>
      <div className="flex flex-wrap items-center justify-between gap-[10px] [@media(width>700px)]:flex-col [@media(width>700px)]:items-start">
        <span className="inline-flex items-center gap-[7px]">
          <AppIcon name={item.test.type === "READING" ? "book" : "headphones"} width="16" height="16" className="text-[color:var(--primary)]" />
          <span className="[font-family:var(--serif)] text-[20px] font-[700] tracking-[-0.2px] leading-[1.4] [@media(max-width:380px)]:text-[19px]">
            {skillLabel(item.test.type)}
          </span>
        </span>
        <HistoryStatus status={item.status} />
      </div>
      <h3 id={titleId} className="mt-[20px] mb-[10px] text-[18px] font-[600] tracking-[-0.3px] leading-[1.6] [overflow-wrap:anywhere]">
        {item.test.title}
      </h3>
      <p className="m-0 flex flex-wrap gap-x-[12px] gap-y-[6px] text-[color:var(--text-muted)] text-[11px] leading-[1.8]">
        <span>{modeLabel(item.mode)}</span>
        <span className="border-l border-solid border-[color:var(--border)] pl-[12px]">Phiên bản {item.version_number}</span>
      </p>
      <p className="mt-[12px] mb-0 flex items-start gap-[7px] text-[color:var(--text-muted)] text-[11px] leading-[1.9]">
        <AppIcon name="history" width="15" height="15" className="mt-[3px] text-[color:var(--primary)]" />
        <HistoryDate item={item} />
      </p>
      <dl className="my-[20px] grid grid-cols-3 gap-[10px] border-y border-solid border-[color:var(--border)] py-[16px] [@media(max-width:380px)]:gap-[9px]">
        {stats.map((stat) => (
          <div key={stat.label} className="min-w-0">
            <dt className="text-[color:var(--text-muted)] text-[10px] leading-[1.8]">{stat.label}</dt>
            <dd
              className={[
                "mt-[7px] text-[12px] font-[600] leading-[1.8] tabular-nums [overflow-wrap:anywhere] [@media(max-width:380px)]:text-[11px]",
                stat.accent ? "text-[color:var(--primary)]" : "text-[color:var(--text)]",
              ].join(" ")}
            >
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
      <HistoryAction item={item} />
    </article>
  );
}

const pageButtonClassName = [
  buttonClassName,
  "h-[36px] min-w-[36px] rounded-[7px] border-[color:var(--control-border)] bg-[var(--surface)] px-[8px] py-0 text-[color:var(--text)] text-[11px]! leading-[1.6]!",
  "disabled:cursor-not-allowed! disabled:opacity-50",
  "[&:enabled:not([aria-current]):hover]:border-[color:var(--brand-accent)] [&:enabled:not([aria-current]):hover]:bg-[var(--surface-hover)] [&:enabled:not([aria-current]):hover]:text-[color:var(--brand-accent)]",
  "aria-[current=page]:border-[color:var(--primary)] aria-[current=page]:bg-[var(--primary)] aria-[current=page]:text-[color:var(--on-primary)]",
  "[&[aria-current=page]:hover]:border-[color:var(--primary-hover)] [&[aria-current=page]:hover]:bg-[var(--primary-hover)]",
  "[@media(max-width:600px)]:min-w-[33px] [@media(max-width:600px)]:px-[7px] [@media(max-width:600px)]:text-[10px]!",
].join(" ");

function HistoryPagination({ pagination, onPage }: { pagination: Paginated<unknown>["pagination"]; onPage: (page: number) => void }) {
  const { page, limit, total, total_pages } = pagination;
  if (!total) return null;
  const pages = [...new Set([1, total_pages, page - 1, page, page + 1])]
    .filter((number) => number >= 1 && number <= total_pages)
    .sort((a, b) => a - b);

  return (
    <div
      className={[
        cardClassName,
        "mt-[24px] flex flex-wrap items-center justify-between gap-[16px] rounded-[12px] px-[20px] py-[18px]",
        "[@media(max-width:1100px)]:gap-[14px] [@media(max-width:700px)]:justify-center [@media(max-width:600px)]:py-[16px]",
        "[@media(max-width:600px)_and_(width>380px)]:px-[14px] [@media(max-width:380px)]:px-[12px]",
      ].join(" ")}
    >
      <p
        className={[
          "m-0 text-[color:var(--text-muted)] text-[11px] leading-[1.9] [&_strong]:text-[color:var(--text)] [&_strong]:font-[500]",
          "[@media(max-width:700px)]:w-full [@media(max-width:700px)]:text-center [@media(max-width:600px)]:text-[10px]",
        ].join(" ")}
      >
        Hiển thị <strong>{(page - 1) * limit + 1}–{Math.min(page * limit, total)}</strong> trong <strong>{total}</strong> lần làm bài
      </p>
      <nav aria-label="Phân trang lịch sử làm bài" className="flex max-w-full flex-wrap items-center justify-center gap-[6px] [@media(max-width:600px)]:gap-[5px]">
        <button type="button" className={pageButtonClassName} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Trang trước">
          <AppIcon name="back" width="16" height="16" />
        </button>
        {pages.map((number, index) => (
          <span key={number} className="inline-flex items-center gap-[6px] [@media(max-width:600px)]:gap-[5px]">
            {index > 0 && number > pages[index - 1] + 1 && (
              <span className="min-w-[12px] text-center text-[color:var(--text-muted)] text-[12px]" aria-hidden="true">…</span>
            )}
            <button
              type="button"
              className={pageButtonClassName}
              aria-label={`Trang ${number}`}
              aria-current={page === number ? "page" : undefined}
              onClick={() => onPage(number)}
            >
              {number}
            </button>
          </span>
        ))}
        <button type="button" className={pageButtonClassName} disabled={page >= total_pages} onClick={() => onPage(page + 1)} aria-label="Trang sau">
          <AppIcon name="arrow" width="16" height="16" />
        </button>
      </nav>
      <span className="text-[color:var(--text-muted)] text-[10px] leading-[1.8] whitespace-nowrap [@media(max-width:1100px)]:hidden">
        Trang {page} / {total_pages}
      </span>
    </div>
  );
}
