"use client";

import { useEffect, useRef, useState } from "react";
import { useResource } from "../state/use-resource";
import { useStudent } from "../state/student-context";
import {
  StudentThemeShell,
  StudentThemeStatus,
} from "../components/student-theme-shell";
import { AppIcon } from "@/frontend/components/ui/icons";
import type { Mode, Paginated, Skill, TestSummary } from "../types";
import { TestCard } from "./catalogue-test-card";
import s from "./catalogue.module.css";

export { TestCard };

export function CataloguePage({
  initialType = "",
}: {
  initialType?: Skill | "";
}) {
  const { user, logout } = useStudent();
  const [type, setType] = useState<Skill | "">(initialType);
  const [mode, setMode] = useState<Mode | "">("");
  const [search, setSearch] = useState("");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setKeyword(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);
  const filter = new URLSearchParams();
  if (mode) filter.set("mode", mode);
  if (keyword) filter.set("search", keyword);
  const countQuery = filter.toString();
  const all = useResource<Paginated<TestSummary>>(
    "/api/tests?limit=1&" + countQuery,
  );
  const reading = useResource<Paginated<TestSummary>>(
    "/api/tests?limit=1&type=READING&" + countQuery,
  );
  const listening = useResource<Paginated<TestSummary>>(
    "/api/tests?limit=1&type=LISTENING&" + countQuery,
  );
  filter.set("page", String(page));
  filter.set("limit", "6");
  if (type) filter.set("type", type);
  const resource = useResource<Paginated<TestSummary>>(
    "/api/tests?" + filter.toString(),
  );
  const tabs = [
    { value: "" as const, label: "Tất cả", count: all.data?.pagination.total },
    {
      value: "READING" as const,
      label: "Reading",
      count: reading.data?.pagination.total,
    },
    {
      value: "LISTENING" as const,
      label: "Listening",
      count: listening.data?.pagination.total,
    },
  ];
  const hasFilters = Boolean(type || mode || search);

  function clearFilters() {
    setSearch("");
    setKeyword("");
    setType("");
    setMode("");
    setPage(1);
  }

  function changePage(nextPage: number) {
    setPage(nextPage);
    resultsHeading.current?.focus();
  }

  return (
    <StudentThemeShell user={user} onLogout={logout}>
      <div className="mx-auto flex w-full max-w-[1040px] min-w-0 flex-col gap-6 text-[color:var(--text)] text-[14px] leading-[1.6] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]" data-quiet-catalogue="true">
        <section aria-labelledby="catalogue-heading">
          <h1
            id="catalogue-heading"
            className="m-0 text-[clamp(28px,2.5vw,30px)] font-bold leading-[1.3]"
          >
            Thư viện đề
          </h1>
        </section>

        <section
          className="flex min-w-0 flex-col gap-3"
          aria-label="Tìm kiếm và lọc đề"
        >
          <div className="relative min-w-0">
            <label htmlFor="catalogue-search" className="sr-only">
              Tìm theo tên đề
            </label>

            <AppIcon
              name="search"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[color:var(--text-muted)]"
              width="18"
              height="18"
            />

            <input
              id="catalogue-search"
              type="search"
              value={search}
              maxLength={100}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm kiếm đề thi…"
              className="block h-12 w-full min-w-0 rounded-lg border border-solid border-[color:var(--control-border)] bg-[var(--surface)] pl-11 pr-4 text-[14px] text-[color:var(--text)] placeholder:text-[color:var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--primary)] max-sm:text-[16px]"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-3 border-b border-solid border-[color:var(--border)] pb-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div
              role="group"
              aria-label="Lọc kỹ năng"
              className="flex min-w-0 flex-wrap items-center gap-x-4 sm:gap-x-6"
            >
              {tabs.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  aria-pressed={type === tab.value}
                  onClick={() => {
                    setType(tab.value);
                    setPage(1);
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 border-0 border-b-2 border-solid border-transparent bg-transparent px-1 text-[13px] font-medium text-[color:var(--text-muted)] hover:text-[color:var(--primary)] aria-pressed:border-[color:var(--primary)] aria-pressed:font-semibold aria-pressed:text-[color:var(--primary)] focus-visible:outline-2 focus-visible:outline-[color:var(--primary)]"
                >
                  <span>{tab.label}</span>
                  <span className="text-[12px] tabular-nums">
                    {tab.count ?? "—"}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-3">
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex min-h-[44px] items-center rounded-md px-2 text-[13px] font-medium text-[color:var(--primary)] hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-[color:var(--primary)]"
                >
                  Xóa bộ lọc
                </button>
              )}

              <div className="min-w-0 flex-1 sm:flex-none">
                <label htmlFor="catalogue-mode" className="sr-only">
                  Chế độ làm bài
                </label>

                <select
                  id="catalogue-mode"
                  value={mode}
                  onChange={(event) => {
                    setMode(event.target.value as Mode | "");
                    setPage(1);
                  }}
                  className="min-h-[44px] w-full min-w-0 rounded-md border border-solid border-[color:var(--control-border)] bg-[var(--surface)] px-3 text-[14px] text-[color:var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--primary)] max-sm:text-[16px] sm:w-auto [&>option]:bg-[var(--surface)] [&>option]:text-[color:var(--text)]"
                >
                  <option value="">Tất cả chế độ</option>
                  <option value="PRACTICE">Luyện tập</option>
                  <option value="MOCK">Thi thử</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {(all.error || reading.error || listening.error) && !resource.error && (
          <div className="flex items-start gap-[10px] px-[18px] py-[14px] border border-solid border-[color:var(--border)] rounded-[12px] bg-[var(--secondary)] text-[color:var(--on-secondary)] [@media(max-width:600px)]:px-[14px] [&>svg]:shrink-0 [&>svg]:mt-[2px] [&>p]:m-0 [&>p]:text-[12px] [&>p]:leading-[1.8] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]" role="status">
            <AppIcon name="info" width="19" height="19" />
            <p>
              Số lượng theo kỹ năng chưa tải được. Danh sách đề vẫn có thể sử
              dụng.
            </p>
          </div>
        )}

        <section
          aria-labelledby="catalogue-results-heading"
          aria-busy={resource.loading}
        >
          <div className="flex flex-wrap items-center justify-between gap-x-[18px] gap-y-[10px] mb-[12px]">
            <h2
              id="catalogue-results-heading"
              ref={resultsHeading}
              className="m-0 text-[color:var(--text)] text-[18px] font-[600] tracking-[-0.3px] leading-[1.6] focus-visible:[outline:3px_solid_var(--brand-accent)] focus-visible:[outline-offset:5px] [@media(max-width:600px)]:text-[16px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]"
              tabIndex={-1}
            >
              Danh sách đề
            </h2>
            <p className="m-0 text-[color:var(--text-muted)] text-[12px] leading-[1.8] [@media(max-width:600px)]:text-[11px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]" role="status">
              {resource.loading
                ? "Đang tải đề…"
                : resource.error
                  ? "Chưa thể tải danh sách đề"
                  : `${resource.data?.pagination.total ?? "—"} đề phù hợp`}
            </p>
          </div>
          {resource.loading ? (
            <StudentThemeStatus
              loading
              icon="library"
              title="Đang tải thư viện đề…"
            />
          ) : resource.error ? (
            <StudentThemeStatus
              error
              title="Chưa thể tải thư viện"
              description={resource.error.message}
              onRetry={resource.reload}
            />
          ) : !resource.data?.items.length ? (
            <StudentThemeStatus
              icon="search"
              title={hasFilters ? "Không tìm thấy đề" : "Chưa có đề luyện tập"}
              description={
                hasFilters
                  ? "Thử tên đề khác hoặc bỏ bộ lọc để xem thêm bài luyện."
                  : "Các đề luyện tập sẽ xuất hiện tại đây khi có sẵn."
              }
            >
              {hasFilters && (
                <button
                  type="button"
                  className="inline-flex min-h-[44px] items-center justify-center gap-[9px] px-[16px] py-[11px] border border-solid border-[color:var(--control-border)] rounded-[8px] bg-[var(--surface)] text-[color:var(--brand-accent)] text-[12px] font-[600] leading-[1.6] [&:hover]:border-[color:var(--brand-accent)] [&:hover]:bg-[var(--surface-hover)] [&>svg]:shrink-0 motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]"
                  onClick={clearFilters}
                >
                  Xóa bộ lọc
                  <AppIcon name="close" width="15" height="15" />
                </button>
              )}
            </StudentThemeStatus>
          ) : (
            <>
              <div className="flex min-w-0 flex-col divide-y divide-[color:var(--border)] border-y border-solid border-[color:var(--border)]">
                {resource.data.items.map((test) => (
                  <TestCard key={test.id} test={test} />
                ))}
              </div>
              <CataloguePagination
                pagination={resource.data.pagination}
                onPage={changePage}
              />
            </>
          )}
        </section>
      </div>
    </StudentThemeShell>
  );
}

function CataloguePagination({
  pagination,
  onPage,
}: {
  pagination: Paginated<unknown>["pagination"];
  onPage: (page: number) => void;
}) {
  const { page, limit, total, total_pages } = pagination;
  if (!total) return null;
  const pages = [...new Set([1, total_pages, page - 1, page, page + 1])]
    .filter((n) => n >= 1 && n <= total_pages)
    .sort((a, b) => a - b);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 py-3 max-sm:justify-center">
      <p className="m-0 text-[color:var(--text-muted)] text-[11px] leading-[1.8] [@media(max-width:600px)]:w-full [@media(max-width:600px)]:text-center motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
        Hiển thị{" "}
        <strong className="text-[color:var(--text)] font-[600] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
          {(page - 1) * limit + 1}–{Math.min(page * limit, total)}
        </strong>{" "}
        trong <strong className="text-[color:var(--text)] font-[600] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">{total}</strong> đề
      </p>
      <nav aria-label="Phân trang thư viện đề" className={`${s.pageNumbers} flex items-center gap-[5px] [@media(max-width:600px)]:justify-center [@media(max-width:600px)]:flex-wrap [@media(max-width:380px)]:gap-[4px]`}>
        <button
            className="grid min-w-[36px] min-h-[36px] place-items-center p-[7px] border border-solid border-[color:var(--control-border)] rounded-[7px] bg-[var(--surface)] text-[color:var(--text)] text-[11px] font-[500] leading-[1.6] [&:hover:not(:disabled)]:border-[color:var(--brand-accent)] [&:hover:not(:disabled)]:bg-[var(--surface-hover)] [&:hover:not(:disabled)]:text-[color:var(--brand-accent)] aria-[current=page]:border-[color:var(--primary)] aria-[current=page]:bg-[var(--primary)] aria-[current=page]:text-[color:var(--on-primary)] [&[aria-current=page]:hover]:border-[color:var(--primary-hover)] [&[aria-current=page]:hover]:bg-[var(--primary-hover)] [&[aria-current=page]:hover]:text-[color:var(--on-primary)] disabled:opacity-[0.45] [@media(max-width:600px)_and_(width>380px)]:min-w-[34px] [@media(max-width:380px)]:min-w-[30px] [@media(max-width:380px)]:min-h-[34px] [@media(max-width:380px)]:p-[6px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]"
          type="button"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          aria-label="Trang trước"
        >
          <AppIcon name="back" width="16" height="16" />
        </button>
        {pages.map((n, i) => (
          <span key={n} className="flex items-center gap-[5px] [@media(max-width:380px)]:gap-[4px]">
            {i > 0 && n > pages[i - 1] + 1 && (
              <span className="px-[2px] text-[color:var(--text-muted)] text-[12px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]" aria-hidden="true">
                …
              </span>
            )}
            <button
            className="grid min-w-[36px] min-h-[36px] place-items-center p-[7px] border border-solid border-[color:var(--control-border)] rounded-[7px] bg-[var(--surface)] text-[color:var(--text)] text-[11px] font-[500] leading-[1.6] [&:hover:not(:disabled)]:border-[color:var(--brand-accent)] [&:hover:not(:disabled)]:bg-[var(--surface-hover)] [&:hover:not(:disabled)]:text-[color:var(--brand-accent)] aria-[current=page]:border-[color:var(--primary)] aria-[current=page]:bg-[var(--primary)] aria-[current=page]:text-[color:var(--on-primary)] [&[aria-current=page]:hover]:border-[color:var(--primary-hover)] [&[aria-current=page]:hover]:bg-[var(--primary-hover)] [&[aria-current=page]:hover]:text-[color:var(--on-primary)] disabled:opacity-[0.45] [@media(max-width:600px)_and_(width>380px)]:min-w-[34px] [@media(max-width:380px)]:min-w-[30px] [@media(max-width:380px)]:min-h-[34px] [@media(max-width:380px)]:p-[6px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]"
              type="button"
              aria-label={`Trang ${n}`}
              aria-current={page === n ? "page" : undefined}
              onClick={() => onPage(n)}
            >
              {n}
            </button>
          </span>
        ))}
        <button
            className="grid min-w-[36px] min-h-[36px] place-items-center p-[7px] border border-solid border-[color:var(--control-border)] rounded-[7px] bg-[var(--surface)] text-[color:var(--text)] text-[11px] font-[500] leading-[1.6] [&:hover:not(:disabled)]:border-[color:var(--brand-accent)] [&:hover:not(:disabled)]:bg-[var(--surface-hover)] [&:hover:not(:disabled)]:text-[color:var(--brand-accent)] aria-[current=page]:border-[color:var(--primary)] aria-[current=page]:bg-[var(--primary)] aria-[current=page]:text-[color:var(--on-primary)] [&[aria-current=page]:hover]:border-[color:var(--primary-hover)] [&[aria-current=page]:hover]:bg-[var(--primary-hover)] [&[aria-current=page]:hover]:text-[color:var(--on-primary)] disabled:opacity-[0.45] [@media(max-width:600px)_and_(width>380px)]:min-w-[34px] [@media(max-width:380px)]:min-w-[30px] [@media(max-width:380px)]:min-h-[34px] [@media(max-width:380px)]:p-[6px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]"
          type="button"
          disabled={page >= total_pages}
          onClick={() => onPage(page + 1)}
          aria-label="Trang sau"
        >
          <AppIcon name="arrow" width="16" height="16" />
        </button>
      </nav>
      <span className="text-[color:var(--text-muted)] text-[10px] leading-[1.8] [@media(max-width:600px)]:w-full [@media(max-width:600px)]:text-center motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
        Trang {page} / {total_pages}
      </span>
    </div>
  );
}
