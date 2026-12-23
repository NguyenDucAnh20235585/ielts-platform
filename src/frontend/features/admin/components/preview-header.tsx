"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { durationLabel, modeLabel, skillLabel } from "@/frontend/features/student/format";
import { isVersionReadOnly, numberLabel, type VersionEditor } from "../client-types";
import type { AdminPreview } from "../state/use-admin-preview";
import { AdminIcon } from "./admin-icons";
import { ConfirmModal } from "./admin-ui";
import { iconButton, muted, tabButton } from "./workspace-ui";

export function PreviewHeader({ version, preview, children }: {
  version: VersionEditor;
  preview: AdminPreview;
  children: ReactNode;
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  const { mode, modes, resource, answered, markedCount } = preview;
  const { test } = version;
  const editLabel = preview.currentQuestion && !isVersionReadOnly(version)
    ? "Sửa câu " + numberLabel(preview.currentQuestion.numbers)
    : null;
  const duration = resource.data
    ? resource.data.test_version.duration_seconds
    : version.settings[mode === "MOCK" ? "mock" : "practice"].duration_seconds;

  return (
    <header className="relative flex min-w-0 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-solid border-[color:var(--border)] bg-[var(--surface)] px-3 py-2 sm:gap-x-3 sm:px-5">
      <Link
        href={preview.workspaceHref}
        prefetch={false}
        className={`${iconButton} inline-flex! size-10! items-center justify-center gap-1.5 ${editLabel ? "lg:w-auto! lg:px-2 text-[color:var(--primary)]!" : ""}`}
        title={editLabel ? "Sửa câu này" : "Quay lại trình soạn"}
        aria-label={editLabel ? `Quay lại trình soạn, ${editLabel.toLowerCase()}` : "Quay lại trình soạn"}
      >
        <AdminIcon name="back" />
        {editLabel && <span className="hidden text-[13px] font-semibold whitespace-nowrap lg:inline">{editLabel}</span>}
      </Link>
      <div className="min-w-0 flex-1">
        <h1 title={test.title} className="truncate text-[15px] font-semibold leading-snug">{test.title}</h1>
        <p className={`${muted} flex items-center gap-1.5 whitespace-nowrap`}>
          <span className="font-medium text-[color:var(--primary)]">Xem trước</span>
          <span>· {skillLabel(test.type)} · v{version.version_number}</span>
          <span className="max-lg:sr-only">· Không lưu bài hay chấm điểm</span>
        </p>
      </div>

      {mode && (
        <div className="flex shrink-0 items-center gap-4 max-md:order-last max-md:w-full max-md:justify-between">
          <span className={`${muted} inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums`} title="Thời lượng làm bài">
            <AdminIcon name="clock" width="16" height="16" />{durationLabel(duration)}
          </span>
          {modes.length > 1 ? (
            <div role="group" aria-label="Chế độ xem trước" className="inline-flex gap-0.5 rounded-lg bg-[var(--background)] p-0.5">
              {modes.map((value) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={value === mode}
                  className={`${tabButton} min-h-8! px-2.5! focus-visible:outline-offset-0!`}
                  onClick={() => preview.changeMode(value)}
                >
                  {modeLabel(value)}
                </button>
              ))}
            </div>
          ) : (
            <span className="whitespace-nowrap text-[13px] font-medium">{modeLabel(mode)}</span>
          )}
        </div>
      )}

      <button
        type="button"
        className={`${iconButton} inline-flex! size-10! items-center justify-center gap-2 text-xs font-medium xl:w-auto! xl:px-3`}
        title="Xóa câu trả lời thử và đánh dấu"
        aria-label="Xóa câu trả lời thử và đánh dấu"
        disabled={!answered && !markedCount}
        onClick={() => setConfirmClear(true)}
      >
        <AdminIcon name="replay" width="18" height="18" />
        <span className="hidden xl:inline">Xóa trả lời thử</span>
      </button>
      {children}

      {confirmClear && (
        <ConfirmModal
          title="Xóa câu trả lời thử?"
          description="Tất cả câu trả lời thử và dấu xem lại trong bản xem trước sẽ bị xóa. Nội dung đề vẫn được giữ nguyên."
          label="Xóa trả lời thử"
          danger
          onClose={() => setConfirmClear(false)}
          onConfirm={preview.clearTrial}
        />
      )}
    </header>
  );
}
