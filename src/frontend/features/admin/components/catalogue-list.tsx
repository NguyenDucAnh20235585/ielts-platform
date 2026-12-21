"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { modeLabel, skillLabel } from "@/frontend/features/student/format";
import { dateLabel, testUrl, versionUrl, type AdminTest, type VersionBrief } from "../client-types";
import { AdminIcon } from "./admin-icons";
import { themeTransition } from "./admin-styles";
import { StatusBadge } from "./admin-ui";
import { TestActions } from "./test-actions";

type RowProps = {
  test: AdminTest;
  onRefresh: () => Promise<unknown>;
};

export function CatalogueList({ tests, onRefresh }: {
  tests: AdminTest[];
  onRefresh: RowProps["onRefresh"];
}) {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      const menu = list.current?.querySelector<HTMLDetailsElement>("details[open]");
      if (menu && event.target instanceof Node && !menu.contains(event.target)) {
        menu.open = false;
      }
    }

    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  return (
    <ul ref={list} role="list" className="divide-y divide-[color:var(--border)] border-y border-solid border-[color:var(--border)]">
      {tests.map((test) => (
        <li
          key={test.id}
          className={[
            "grid min-w-0 grid-cols-1 items-center gap-x-5 gap-y-2 px-1 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-2",
            "lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_12rem] lg:gap-x-6",
            "hover:bg-[var(--surface-hover)] focus-within:bg-[var(--surface-hover)]",
            themeTransition,
          ].join(" ")}
        >
          <div className="min-w-0">
            <h3 className="text-base leading-snug font-semibold [overflow-wrap:anywhere]">
              <Link
                href={testUrl(test.id)}
                className="rounded-sm hover:text-[color:var(--primary)]! hover:underline! hover:underline-offset-4"
              >
                {test.title}
              </Link>
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[color:var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <AdminIcon name={test.type === "READING" ? "book" : "headphones"} width="15" height="15" />
                {skillLabel(test.type)}
              </span>
              <span aria-hidden="true">·</span>
              <time dateTime={test.updated_at} className="tabular-nums">
                <span className="sr-only">Cập nhật </span>{dateLabel(test.updated_at)}
              </time>
            </div>
            {test.description && (
              <p className="mt-1 line-clamp-1 text-[13px] text-[color:var(--text-muted)] [overflow-wrap:anywhere]">
                {test.description}
              </p>
            )}
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 lg:grid lg:grid-cols-[7rem_minmax(0,1fr)]">
            <StatusBadge status={test.status} />
            <div className="grid min-w-0 gap-1">
              {test.current_version && <VersionSummary version={test.current_version} title={test.title} />}
              {test.draft_version && <VersionSummary version={test.draft_version} title={test.title} />}
              {!test.current_version && !test.draft_version && (
                <Link href={testUrl(test.id)} className="text-xs text-[color:var(--primary)]! hover:underline!">
                  Xem các phiên bản
                </Link>
              )}
            </div>
          </div>

          <CatalogueActions test={test} onRefresh={onRefresh} />
        </li>
      ))}
    </ul>
  );
}

function VersionSummary({ version, title }: { version: VersionBrief; title: string }) {
  const label = `${version.status === "DRAFT" ? "Nháp" : "Hiện hành"} · v${version.version_number}`;
  return (
    <div className="flex flex-wrap items-center gap-x-2 text-xs leading-relaxed">
      {version.modes.length ? (
        <Link
          href={versionUrl(version.id) + "/preview"}
          prefetch={false}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-sm font-medium sm:min-h-7 hover:text-[color:var(--primary)]! hover:underline! hover:underline-offset-4"
          aria-label={`Xem trước ${title}, ${label}`}
          title="Xem trước"
        >
          <AdminIcon name="eye" width="15" height="15" className="text-[color:var(--primary)]" />
          {label}
        </Link>
      ) : <span className="font-medium">{label}</span>}
      <span className="text-[color:var(--text-muted)]">
        {version.modes.map(modeLabel).join(", ") || "Chưa bật chế độ"}
      </span>
    </div>
  );
}

function CatalogueActions({ test, onRefresh }: RowProps) {
  const archived = test.visibility === "ARCHIVED";
  const draft = archived ? null : test.draft_version;

  return (
    <div className="flex items-center justify-between gap-2 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:justify-end lg:col-start-3 lg:row-span-1">
      <Link
        href={draft ? versionUrl(draft.id) : testUrl(test.id)}
        aria-label={`${draft ? "Soạn nháp" : "Chi tiết"} ${test.title}`}
        className={[
          "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3 text-[13px] font-semibold whitespace-nowrap",
          draft
            ? "bg-[var(--secondary)] text-[color:var(--on-secondary)]! hover:bg-[var(--primary)] hover:text-[color:var(--on-primary)]!"
            : "text-[color:var(--primary)]! hover:underline! hover:underline-offset-4",
          themeTransition,
        ].join(" ")}
      >
        {draft ? <><AdminIcon name="edit" width="16" height="16" />Soạn nháp</> : <>Chi tiết<AdminIcon name="arrow" width="16" height="16" /></>}
      </Link>

      {!archived && (
        <details
          name="catalogue-actions"
          className="relative"
          onBlur={(event) => {
            if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) {
              event.currentTarget.open = false;
            }
          }}
          onKeyDown={(event) => {
            if (event.key !== "Escape" || !event.currentTarget.open) return;
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }}
        >
          <summary
            aria-label={`Thao tác khác với ${test.title}`}
            title="Thao tác khác"
            className="grid size-11 cursor-pointer list-none place-items-center rounded-md text-[color:var(--text-muted)] hover:bg-[var(--secondary)] hover:text-[color:var(--primary)] [&::-webkit-details-marker]:hidden"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <circle cx="4" cy="10" r="1.7" /><circle cx="10" cy="10" r="1.7" /><circle cx="16" cy="10" r="1.7" />
            </svg>
          </summary>
          <div className={[
            "absolute top-full right-0 z-10 mt-1 w-44 rounded-lg border border-solid border-[color:var(--border)] bg-[var(--surface)] p-2",
            "shadow-[0_8px_24px_color-mix(in_srgb,var(--text)_8%,transparent)]",
            "[&>div]:grid [&>div]:gap-0 [&_button]:min-h-11 [&_button]:gap-2 [&_button]:px-3 [&_button]:text-[13px]! [&_button]:font-medium! [&_button:hover]:bg-[var(--surface-hover)]",
          ].join(" ")}>
            {draft && (
              <Link
                href={testUrl(test.id)}
                className="flex min-h-11 items-center gap-2 rounded-md px-3 text-[13px] font-medium hover:bg-[var(--surface-hover)]"
              >
                <AdminIcon name="library" width="18" height="18" />
                Chi tiết đề
              </Link>
            )}
            <TestActions test={test} compact onComplete={onRefresh} />
          </div>
        </details>
      )}
    </div>
  );
}
