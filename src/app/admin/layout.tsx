import type { Metadata } from "next";
import { adminControls } from "@/frontend/features/admin/components/admin-styles";
import { AdminProvider } from "@/frontend/features/admin/state/admin-context";
import { FoundationTheme } from "@/frontend/features/foundation/foundation-theme";

export const metadata: Metadata = { title: "Quản trị | IELTS R&L", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <FoundationTheme>
      <div className={`flex min-h-dvh min-w-0 flex-1 flex-col font-sans text-[14px] leading-[1.6] ${adminControls}`}>
        <AdminProvider>{children}</AdminProvider>
      </div>
    </FoundationTheme>
  );
}
