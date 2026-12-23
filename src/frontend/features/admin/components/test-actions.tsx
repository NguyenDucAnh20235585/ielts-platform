"use client";

import { useState } from "react";
import type { AdminTest } from "../client-types";
import { adminApi, testApiUrl } from "../client-api";
import { ConfirmModal } from "./admin-ui";
import { AdminIcon } from "./admin-icons";
import { useAdmin } from "../state/admin-context";

const actionLink = "inline-flex min-h-[34px] items-center gap-[6px] rounded-[4px] text-[12px]! font-[600]! leading-[1.6]! hover:underline hover:underline-offset-4";
const labels = { hide: "Ẩn đề", unhide: "Hiện lại đề", archive: "Lưu trữ đề" };
const descriptions = {
  hide: "Đề sẽ được ẩn khỏi danh sách học viên và chặn lượt làm mới. Lượt đang làm vẫn có thể hoàn tất. Kết quả cũ được giữ nguyên.",
  unhide: "Đề chỉ xuất hiện cho học viên khi có phiên bản đã xuất bản và đủ quyền truy cập. Nội dung và kết quả cũ được giữ nguyên.",
  archive: "Đề sẽ ngừng nhận lượt làm mới và không thể hiện lại trong phiên bản hiện tại của hệ thống. Lượt đang làm có thể hoàn tất, lịch sử được giữ nguyên.",
};

export function TestActions({ test, onComplete }: {
  test: AdminTest;
  onComplete: () => Promise<unknown>;
}) {
  const [action, setAction] = useState<keyof typeof labels | null>(null);
  const { confirmLeave } = useAdmin();
  if (test.visibility === "ARCHIVED") return null;
  const hidden = test.visibility === "HIDDEN";

  return (
    <>
      <div className="flex flex-wrap gap-x-[14px] gap-y-[4px]">
        <button
          className={`${actionLink} text-[color:var(--primary)]`}
          type="button"
          onClick={() => confirmLeave(() => setAction(hidden ? "unhide" : "hide"))}
        >
          <AdminIcon name={hidden ? "eye" : "hide"} />{hidden ? "Hiện lại" : "Ẩn đề"}
        </button>
        <button
          className={`${actionLink} text-[color:var(--danger)]`}
          type="button"
          onClick={() => confirmLeave(() => setAction("archive"))}
        >
          <AdminIcon name="archive" />Lưu trữ
        </button>
      </div>
      {action && (
        <ConfirmModal
          title={labels[action]}
          description={descriptions[action]}
          label={labels[action]}
          danger={action === "archive"}
          onClose={() => setAction(null)}
          onConfirm={async () => {
            await adminApi(testApiUrl(test.id) + "/" + action, { method: "POST" });
            await onComplete();
          }}
        />
      )}
    </>
  );
}
