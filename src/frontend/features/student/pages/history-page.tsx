"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppIcon } from "@/frontend/components/ui/icons";
import { studentApi } from "../api";
import { useStudent } from "../state/student-context";
import {
  StudentThemeShell,
  StudentThemeStatus,
} from "../components/student-theme-shell";
import { dateLabel, isFinished } from "../format";
import type { HistoryItem, Paginated } from "../types";

type HistoryFilter = "ALL" | "ACTIVE" | "FINISHED";

type HistorySlice = {
  items: HistoryItem[];
  hasNext: boolean;
};

type HistoryState = {
  key: string;
  data: HistorySlice | null;
  error: Error | null;
};

const PAGE_SIZE = 10;

const filters = [
  { value: "ALL", label: "Tất cả" },
  { value: "ACTIVE", label: "Đang làm" },
  { value: "FINISHED", label: "Đã hoàn thành" },
] as const;

// Preserve the existing API and server ordering.
async function readHistoryPage(
  page: number,
  limit: number,
  testId: string,
  signal: AbortSignal,
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (testId) {
    params.set("test_id", testId);
  }

  return studentApi<Paginated<HistoryItem>>(
    "/api/attempts?" + params.toString(),
    { signal },
  );
}

async function loadHistory(
  filter: HistoryFilter,
  page: number,
  testId: string,
  signal: AbortSignal,
): Promise<HistorySlice> {
  // Keep normal server pagination for the unfiltered list.
  if (filter === "ALL") {
    const result = await readHistoryPage(
      page,
      PAGE_SIZE,
      testId,
      signal,
    );

    return {
      items: result.items,
      hasNext: page < result.pagination.total_pages,
    };
  }

  // The existing API exposes individual attempt statuses.
  // Scan server pages in their original order rather than
  // filtering only the currently visible page.
  const offset = (page - 1) * PAGE_SIZE;
  const items: HistoryItem[] = [];

  let matched = 0;
  let serverPage = 1;

  while (true) {
    signal.throwIfAborted();

    const result = await readHistoryPage(
      serverPage,
      100,
      testId,
      signal,
    );

    for (const item of result.items) {
      const matches =
        filter === "ACTIVE"
          ? item.status === "CREATED" ||
            item.status === "IN_PROGRESS"
          : isFinished(item.status);

      if (!matches) continue;

      if (matched >= offset) {
        items.push(item);
      }

      matched += 1;

      // One extra matching item confirms another page exists.
      if (items.length > PAGE_SIZE) {
        return {
          items: items.slice(0, PAGE_SIZE),
          hasNext: true,
        };
      }
    }

    if (
      result.items.length === 0 ||
      serverPage >= result.pagination.total_pages
    ) {
      return { items, hasNext: false };
    }

    serverPage += 1;
  }
}

export function HistoryPage({
  initialTestId = "",
}: {
  initialTestId?: string;
}) {
  const { user, logout } = useStudent();

  const [filter, setFilter] =
    useState<HistoryFilter>("ALL");

  const [testId, setTestId] =
    useState(initialTestId);

  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);

  const [state, setState] =
    useState<HistoryState | null>(null);

  const requestKey = JSON.stringify([
    filter,
    testId,
    page,
    revision,
  ]);

  useEffect(() => {
    const controller = new AbortController();

    void loadHistory(
      filter,
      page,
      testId,
      controller.signal,
    ).then(
      (data) => {
        if (!controller.signal.aborted) {
          setState({
            key: requestKey,
            data,
            error: null,
          });
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setState({
            key: requestKey,
            data: null,
            error:
              error instanceof Error
                ? error
                : new Error("Không thể tải lịch sử."),
          });
        }
      },
    );

    return () => controller.abort();
  }, [filter, page, testId, requestKey]);

  const current =
    state?.key === requestKey ? state : null;

  const loading = current === null;
  const data = current?.data;
  const error = current?.error;

  function changeFilter(next: HistoryFilter) {
    setFilter(next);
    setPage(1);
  }

  function clearTestFilter() {
    setTestId("");
    setPage(1);
  }

  function reload() {
    setRevision((value) => value + 1);
  }

  return (
    <StudentThemeShell user={user} onLogout={logout}>
      <div
        data-quiet-history="true"
        className="mx-auto flex w-full max-w-[1040px] min-w-0 flex-col gap-6 text-[color:var(--text)]"
      >
        <h1
          id="history-heading"
          className="m-0 text-[clamp(28px,2.5vw,30px)] font-bold leading-[1.3]"
        >
          Lịch sử làm bài
        </h1>

        <div
          role="group"
          aria-label="Lọc lịch sử làm bài"
          className="flex min-w-0 flex-wrap items-center gap-x-4 border-b border-solid border-[color:var(--border)] sm:gap-x-6"
        >
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              onClick={() => changeFilter(item.value)}
              className="inline-flex min-h-[44px] items-center border-0 border-b-2 border-solid border-transparent bg-transparent px-1 text-[14px] font-medium text-[color:var(--text-muted)] hover:text-[color:var(--primary)] aria-pressed:border-[color:var(--primary)] aria-pressed:text-[color:var(--primary)] focus-visible:outline-2 focus-visible:outline-[color:var(--primary)]"
            >
              {item.label}
            </button>
          ))}
        </div>

        {testId && (
          <div className="flex flex-wrap items-center gap-3 text-[13px]">
            <span className="text-[color:var(--text-muted)]">
              Đang xem lịch sử của một đề
            </span>

            <button
              type="button"
              onClick={clearTestFilter}
              className="min-h-[36px] bg-transparent px-1 font-medium text-[color:var(--primary)] hover:underline"
            >
              Xem tất cả đề
            </button>
          </div>
        )}

        <section
          aria-label="Các lần làm bài"
          aria-busy={loading}
          className="min-w-0"
        >
          {loading ? (
            <StudentThemeStatus
              loading
              title="Đang tải lịch sử…"
            />
          ) : error ? (
            <StudentThemeStatus
              error
              title="Chưa thể tải lịch sử"
              description={error.message}
              onRetry={reload}
            />
          ) : !data?.items.length ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <p
                role="status"
                className="m-0 text-[14px] text-[color:var(--text-muted)]"
              >
                {filter === "ACTIVE"
                  ? "Không có bài đang làm."
                  : filter === "FINISHED"
                    ? "Chưa có bài hoàn thành."
                    : "Chưa có lịch sử làm bài."}
              </p>

              {filter !== "ALL" || testId ? (
                <button
                  type="button"
                  onClick={() => {
                    setFilter("ALL");
                    clearTestFilter();
                  }}
                  className="min-h-[44px] bg-transparent text-[14px] font-medium text-[color:var(--primary)] hover:underline"
                >
                  Xem tất cả
                </button>
              ) : (
                <Link
                  href="/student/tests"
                  className="inline-flex min-h-[44px] items-center gap-2 text-[14px]"
                >
                  <span className="text-[color:var(--primary)]">
                    Đến thư viện đề
                  </span>
                  <AppIcon
                    name="arrow"
                    width="16"
                    height="16"
                  />
                </Link>
              )}
            </div>
          ) : (
            <ul className="m-0 list-none divide-y divide-[color:var(--border)] p-0">
              {data.items.map((item) => (
                <HistoryRow
                  key={item.id}
                  item={item}
                />
              ))}
            </ul>
          )}

          {!loading &&
            !error &&
            data &&
            (page > 1 || data.hasNext) && (
              <nav
                aria-label="Phân trang lịch sử"
                className="mt-5 flex items-center justify-center gap-5 border-t border-solid border-[color:var(--border)] pt-4"
              >
                <button
                  type="button"
                  aria-label="Trang trước"
                  disabled={page <= 1}
                  onClick={() =>
                    setPage((value) => value - 1)
                  }
                  className="grid size-10 place-items-center rounded-md bg-transparent text-[color:var(--primary)] enabled:hover:bg-[var(--surface-hover)] disabled:opacity-30"
                >
                  <AppIcon
                    name="back"
                    width="18"
                    height="18"
                  />
                </button>

                <span
                  aria-current="page"
                  className="text-[13px] tabular-nums text-[color:var(--text-muted)]"
                >
                  Trang {page}
                </span>

                <button
                  type="button"
                  aria-label="Trang sau"
                  disabled={!data.hasNext}
                  onClick={() =>
                    setPage((value) => value + 1)
                  }
                  className="grid size-10 place-items-center rounded-md bg-transparent text-[color:var(--primary)] enabled:hover:bg-[var(--surface-hover)] disabled:opacity-30"
                >
                  <AppIcon
                    name="arrow"
                    width="18"
                    height="18"
                  />
                </button>
              </nav>
            )}
        </section>
      </div>
    </StudentThemeShell>
  );
}

function HistoryRow({
  item,
}: {
  item: HistoryItem;
}) {
  const finished = isFinished(item.status);
  const date = item.submitted_at ?? item.started_at;

  const score =
    item.raw_score === null
      ? "—"
      : `${item.raw_score}/${item.max_score ?? "—"}`;

  const href =
    "/student/attempts/" +
    item.id +
    (finished ? "/result" : "");

  return (
    <li className="min-w-0">
      <Link
        href={href}
        aria-label={`${finished ? "Xem kết quả" : "Tiếp tục làm bài"} ${item.test.title}${date ? ", " + dateLabel(date) : ""}${finished ? ", điểm " + score : ""}`}
        className="flex min-h-[72px] min-w-0 items-center gap-3 rounded-sm px-2 py-4 no-underline hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-[color:var(--primary)] sm:gap-6 motion-safe:transition-colors motion-safe:duration-[180ms]"
      >
        <div className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold leading-[1.6] text-[color:var(--text)] [overflow-wrap:anywhere] sm:text-[16px]">
            {item.test.title}
          </span>

          {date ? (
            <time
              dateTime={date}
              className="mt-1 block text-[13px] leading-[1.6] text-[color:var(--text-muted)]"
            >
              {dateLabel(date).split(" · ")[0]}
            </time>
          ) : (
            <span className="mt-1 block text-[13px] text-[color:var(--text-muted)]">
              {item.status === "CREATED"
                ? "Chưa bắt đầu"
                : "—"}
            </span>
          )}
        </div>

        <span
          className={[
            "shrink-0 whitespace-nowrap text-[13px] font-medium tabular-nums sm:text-[14px]",
            finished
              ? "text-[color:var(--text)]"
              : "text-[color:var(--primary)]",
          ].join(" ")}
        >
          {finished ? score : "Tiếp tục"}
        </span>

        <AppIcon
          name="arrow"
          width="16"
          height="16"
          className="shrink-0 text-[color:var(--text-muted)]"
        />
      </Link>
    </li>
  );
}
