"use client";

import { StudentThemeShell, StudentThemeStatus } from "@/frontend/features/student/components/student-theme-shell";
import { useStudent } from "@/frontend/features/student/state/student-context";

export default function StudentError({ reset }: { reset: () => void }) {
  const { user, logout } = useStudent();

  return (
    <StudentThemeShell user={user} onLogout={logout} centered>
      <StudentThemeStatus
        error
        headingAs="h1"
        title="Chưa thể hiển thị trang"
        description="Thử tải lại trang để tiếp tục."
        onRetry={reset}
      />
    </StudentThemeShell>
  );
}
