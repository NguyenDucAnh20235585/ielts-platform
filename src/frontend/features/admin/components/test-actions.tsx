"use client";

import { useState } from "react";
import type { AdminTest } from "../client-types";
import { adminApi } from "../client-api";
import { ConfirmModal } from "./admin-ui";
import { AdminIcon } from "./admin-icons";
import { useAdmin } from "../state/admin-context";

const compactButton = "inline-flex min-h-[34px] items-center gap-[6px] rounded-[4px] text-[12px]! font-[600]! leading-[1.6]! hover:underline hover:underline-offset-4";
const detailButton = [
  "inline-flex min-h-[44px] items-center justify-center gap-[8px] rounded-[8px] border border-solid px-[16px] py-[10px]",
  "text-[13px]! font-[600]! leading-[1.6]! whitespace-nowrap @max-[410px]:grow",
  "motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]",
].join(" ");
const visibilityButton = `${detailButton} border-[color:var(--control-border)] bg-[var(--surface)] text-[color:var(--text)] hover:border-[color:var(--brand-accent)] hover:bg-[var(--surface-hover)]`;
const archiveButton = `${detailButton} border-[color:var(--danger)] bg-[var(--surface)] text-[color:var(--danger)] hover:bg-[var(--danger-surface)]`;

export function TestActions({ test, onComplete, compact = false }: { test: AdminTest; onComplete: () => Promise<unknown>; compact?: boolean }) {
  const [action, setAction] = useState<"hide" | "unhide" | "archive" | null>(null);
  const { confirmLeave } = useAdmin();
  if (test.visibility === "ARCHIVED") return null;
  const hidden = test.visibility === "HIDDEN";
  const labels = { hide: "Ẩn đề", unhide: "Hiện lại đề", archive: "Lưu trữ đề" };
  const description = {
    hide: "Đề sẽ được ẩn khỏi danh sách học viên và chặn lượt làm mới. Lượt đang làm vẫn có thể hoàn tất; kết quả cũ được giữ nguyên.",
    unhide: "Đề chỉ xuất hiện cho học viên khi có phiên bản đã xuất bản và đủ quyền truy cập. Nội dung và kết quả cũ được giữ nguyên.",
    archive: "Đề sẽ ngừng nhận lượt làm mới và không thể hiện lại trong phiên bản hiện tại của hệ thống. Lượt đang làm có thể hoàn tất, lịch sử được giữ nguyên.",
  };
  return (
    <>
      <div className={compact ? "flex flex-wrap gap-x-[14px] gap-y-[4px]" : "flex flex-wrap gap-[10px] @max-[410px]:w-full"}>
        <button
          className={compact ? `${compactButton} text-[color:var(--primary)]` : visibilityButton}
          type="button"
          onClick={() => confirmLeave(() => setAction(hidden ? "unhide" : "hide"))}
        >
          <AdminIcon name={hidden ? "eye" : "hide"} />{hidden ? "Hiện lại" : "Ẩn đề"}
        </button>
        <button
          className={compact ? `${compactButton} text-[color:var(--danger)]` : archiveButton}
          type="button"
          onClick={() => confirmLeave(() => setAction("archive"))}
        >
          <AdminIcon name="archive" />Lưu trữ
        </button>
      </div>
      {action && (
        <ConfirmModal
          title={labels[action]}
          description={description[action]}
          label={labels[action]}
          danger={action === "archive"}
          onClose={() => setAction(null)}
          onConfirm={async () => {
            await adminApi("/api/admin/tests/" + test.id + "/" + action, { method: "POST" });
            await onComplete();
          }}
        />
      )}
    </>
  );
}
