"use client";

import { AdminStatusPage } from "@/frontend/features/admin/components/admin-status-page";

export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <AdminStatusPage
      status="error"
      title="Chưa thể hiển thị trang quản trị"
      description="Vui lòng tải lại trang để tiếp tục."
      onRetry={reset}
    />
  );
}
