"use client";

import Link from "next/link";
import FoundationIcon from "@/frontend/features/foundation/foundation-icons";
import { AppIcon } from "@/frontend/components/ui/icons";
import { useStudent } from "../state/student-context";
import { StudentThemeShell } from "../components/student-theme-shell";
import { useResource } from "../state/use-resource";
import { modeLabel } from "../format";
import type { HistoryItem, Paginated } from "../types";
import s from "./overview.module.css";

const skills = [
  {
    type: "READING",
    label: "Reading",
    icon: "book",
  },
  {
    type: "LISTENING",
    label: "Listening",
    icon: "headphones",
  },
] as const;

export function OverviewPage() {
  const { user, logout } = useStudent();

  const ongoing = useResource<Paginated<HistoryItem>>(
    "/api/attempts?status=IN_PROGRESS&limit=3",
  );

  const prepared = useResource<Paginated<HistoryItem>>(
    "/api/attempts?status=CREATED&limit=3",
  );

  const active =
    ongoing.data?.items[0] ??
    prepared.data?.items[0] ??
    null;

  const loading = ongoing.loading || prepared.loading;
  const activeError = ongoing.error ?? prepared.error;

  const activeCount =
    (ongoing.data?.pagination.total ?? 0) +
    (prepared.data?.pagination.total ?? 0);

  return (
    <StudentThemeShell user={user} onLogout={logout}>
      <div
        data-quiet-overview="true"
        className={`${s.overview} mx-auto w-full max-w-[720px] min-w-0 pt-[clamp(24px,8vh,80px)] pb-8`}
      >
        <section
          aria-labelledby="overview-heading"
          className="flex min-w-0 flex-col gap-7"
        >
          <h1
            id="overview-heading"
            className="m-0 text-center text-[clamp(24px,3vw,30px)] font-semibold leading-[1.4] tracking-[-0.5px] text-[color:var(--text)]"
          >
            Hôm nay bạn muốn luyện tập gì?
          </h1>

          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
            {skills.map((skill) => (
              <Link
                key={skill.type}
                href={`/student/tests?type=${skill.type}`}
                aria-label={`Luyện ${skill.label}`}
                className="group flex min-h-[180px] min-w-0 flex-col items-center justify-center gap-4 rounded-xl border border-solid border-[color:var(--border)] bg-[var(--surface)] p-6 hover:border-[color:var(--primary)] hover:bg-[var(--surface-hover)] motion-safe:transition-colors motion-safe:duration-[180ms]"
              >
                <FoundationIcon
                  name={skill.icon}
                  className="size-10 text-[color:var(--primary)]"
                  strokeWidth="1.3"
                />

                <span className="text-[24px] font-semibold leading-[1.4] text-[color:var(--text)]">
                  {skill.label}
                </span>

                <AppIcon
                  name="arrow"
                  className="text-[color:var(--primary)]"
                  width="18"
                  height="18"
                />
              </Link>
            ))}
          </div>
        </section>

        {loading ? (
          <p
            role="status"
            className="m-0 text-center text-[12px] text-[color:var(--text-muted)]"
          >
            Đang tải bài đang làm…
          </p>
        ) : activeError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-center gap-3 text-[13px]"
          >
            <span className="text-[color:var(--text-muted)]">
              Chưa thể tải bài đang làm.
            </span>

            <button
              type="button"
              className="min-h-[40px] rounded-sm bg-transparent px-2 font-medium text-[color:var(--primary)] hover:underline"
              onClick={() => {
                ongoing.reload();
                prepared.reload();
              }}
            >
              Thử lại
            </button>
          </div>
        ) : active ? (
          <section
            aria-labelledby="active-heading"
            className="flex min-w-0 flex-col gap-3"
          >
            <h2
              id="active-heading"
              className="m-0 text-[14px] font-medium leading-[1.6] text-[color:var(--text-muted)]"
            >
              Bài đang làm
            </h2>

            <div className="flex min-w-0 flex-col gap-3 border-y border-solid border-[color:var(--border)] py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <div className="min-w-0 flex-1">
                <h3 className="m-0 text-[15px] font-semibold leading-[1.6] text-[color:var(--text)] [overflow-wrap:anywhere]">
                  {active.test.title}
                </h3>

                <p className="mb-0 mt-1 text-[12px] leading-[1.7] text-[color:var(--text-muted)]">
                  {active.test.type === "READING"
                    ? "Reading"
                    : "Listening"}

                  {" · "}

                  {modeLabel(active.mode)}

                  {active.status === "CREATED" &&
                    " · Chưa bắt đầu"}
                </p>
              </div>

              <Link
                href={"/student/attempts/" + active.id}
                aria-label={`Tiếp tục ${active.test.title}`}
                className={`${s.textLink} shrink-0 self-start rounded-sm sm:self-auto`}
              >
                Tiếp tục
                <AppIcon
                  name="arrow"
                  width="16"
                  height="16"
                />
              </Link>
            </div>

            {activeCount > 1 && (
              <div className="flex justify-end">
                <Link
                  href="/student/tests"
                  className={s.textLink}
                >
                  Xem thêm trong thư viện
                  <AppIcon
                    name="arrow"
                    width="15"
                    height="15"
                  />
                </Link>
              </div>
            )}
          </section>
        ) : null}
      </div>
    </StudentThemeShell>
  );
}
