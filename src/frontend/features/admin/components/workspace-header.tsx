import Link from "next/link";
import { FoundationThemeToggle } from "@/frontend/features/foundation/foundation-theme";
import { skillLabel } from "@/frontend/features/student/format";
import { previewUrl, testUrl } from "../client-types";
import type { AdminWorkspace } from "../state/use-admin-workspace";
import { AdminIcon } from "./admin-icons";
import { smallPrimary, smallSecondary, themeTransition } from "./admin-styles";
import { iconButton, workspaceTab } from "./workspace-ui";

const tabs = [
  { value: "content", label: "Nội dung" },
  { value: "settings", label: "Cấu hình" },
  { value: "validation", label: "Kiểm tra" },
] as const;

export function WorkspaceHeader({ editor, message }: { editor: AdminWorkspace; message: string | null }) {
  const { version, tab, readOnly, busy, dirty, report, error } = editor;
  const { test } = version;
  const status = busy ? "Đang xử lý…" : dirty ? "Chưa lưu" : message;
  const locked = test.status === "ARCHIVED" || version.status === "ARCHIVED" ? "Đã lưu trữ" : "Đã xuất bản";

  return (
    <header className={`shrink-0 border-b border-solid border-[color:var(--border)] bg-[var(--surface)] ${themeTransition}`}>
      <div className="flex min-w-0 items-center gap-2 px-3 py-2 sm:gap-3 sm:px-5">
        <Link
          href={testUrl(test.id)}
          className={`${iconButton} size-10! hover:bg-[var(--surface-hover)]`}
          aria-label="Quay lại chi tiết đề"
          title="Chi tiết đề"
        >
          <AdminIcon name="back" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] leading-snug font-semibold" title={test.title}>{test.title}</h1>
          <p className="flex flex-wrap gap-x-2 text-xs leading-relaxed text-[color:var(--text-muted)]">
            <span>{skillLabel(test.type)} · v{version.version_number}</span>
            <span>{readOnly ? `${locked} · Chỉ đọc` : "Bản nháp"}</span>
            {test.status === "HIDDEN" && <span className="text-[color:var(--warning)]">Đang ẩn</span>}
          </p>
        </div>
        <div className="[&>button]:border-transparent [&>button]:bg-transparent [&>button]:text-[color:var(--text-muted)] [&>button:hover]:bg-[var(--surface-hover)]">
          <FoundationThemeToggle />
        </div>
        <Link
          href={previewUrl(version.id, editor.selection.question?.id)}
          prefetch={false}
          className={`${smallSecondary} max-sm:size-10 max-sm:px-0!`}
          aria-label="Xem trước"
          title="Xem trước"
        >
          <AdminIcon name="eye" /><span className="hidden sm:inline">Xem trước</span>
        </Link>
        {!readOnly && (
          <button
            type="button"
            className={`${smallPrimary} max-sm:min-h-10`}
            disabled={busy || dirty}
            title={dirty ? "Lưu thay đổi trước khi xuất bản" : "Kiểm tra và xuất bản"}
            onClick={() => void editor.validate(true)}
          >
            <AdminIcon name="publish" className="max-sm:hidden" />Xuất bản
          </button>
        )}
      </div>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 px-3 sm:px-5">
        <nav aria-label="Trình soạn phiên bản" className="flex items-center gap-3 sm:gap-6">
          {tabs.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              disabled={busy}
              onClick={() => editor.changeTab(value)}
              className={workspaceTab}
            >
              {label}
              {value === "validation" && report && report.errors.length > 0 && (
                <span className="text-[color:var(--danger)]">({report.errors.length})</span>
              )}
            </button>
          ))}
        </nav>
        <span
          role="status"
          className={`inline-flex items-center gap-1 text-xs empty:hidden ${dirty ? "text-[color:var(--warning)]" : "text-[color:var(--text-muted)]"}`}
        >
          {status && !busy && <AdminIcon name={dirty ? "edit" : "check"} width="15" height="15" />}
          {status}
        </span>
      </div>
      {error && (
        <div role="alert" className="flex items-center justify-between gap-2 bg-[var(--danger-surface)] px-4 py-1 text-[13px] text-[color:var(--danger)]">
          {error}
          <button className={iconButton} type="button" onClick={editor.dismissError} aria-label="Đóng thông báo">
            <AdminIcon name="close" />
          </button>
        </div>
      )}
    </header>
  );
}
