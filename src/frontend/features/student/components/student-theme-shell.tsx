"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { FoundationFooter } from "@/frontend/features/foundation/foundation-footer";
import { FoundationTheme, FoundationThemeToggle } from "@/frontend/features/foundation/foundation-theme";
import { foundationClasses } from "@/frontend/features/foundation/foundation-primitives";
import { AppIcon, type IconName } from "@/frontend/components/ui/icons";
import type { StudentUser } from "../types";
import s from "./student-theme-shell.module.css";

const navigation: { href: string; label: string; icon: IconName }[] = [
  { href: "/student", label: "Tổng quan", icon: "home" },
  { href: "/student/tests", label: "Thư viện đề", icon: "library" },
  { href: "/student/history", label: "Lịch sử làm bài", icon: "history" },
];

// Pages opt in to this shell individually while the student UI is migrated.
export function StudentThemeShell({ children, user, onLogout, centered = false }: {
  children: ReactNode;
  user?: StudentUser;
  onLogout?: () => Promise<void>;
  centered?: boolean;
}) {
  const pathname = usePathname();
  const name = user?.profile.display_name || user?.email?.split("@")[0] || "Học viên";

  return (
    <FoundationTheme>
      <a className={foundationClasses.skipLink} href="#noi-dung-hoc-vien">Chuyển đến nội dung chính</a>
      <header className="relative z-[1] shrink-0 [border-bottom:1px_solid_var(--border)] bg-[var(--surface)] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]">
        <div className={`${foundationClasses.container} flex min-h-[72px] items-center justify-between gap-[24px] [@media(max-width:900px)_and_(width>600px)]:min-h-[62px] [@media(max-width:600px)]:min-h-[64px] [@media(max-width:600px)]:gap-[12px]`}>
          <Link href="/" className={foundationClasses.brand} aria-label="Ms Chau’s IELTS — Trang chủ">
            Ms Chau’s IELTS
          </Link>
          <div className="flex items-center gap-[16px] [@media(max-width:900px)_and_(width>600px)]:gap-[12px] [@media(max-width:600px)]:gap-[8px]">
            {user && (
              <div className="flex min-w-0 items-center gap-[10px] pr-[16px] [border-right:1px_solid_var(--border)] [@media(max-width:1100px)]:pr-0 [@media(max-width:1100px)]:border-r-0 [@media(max-width:600px)]:hidden motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]">
                <span className="grid size-[38px] shrink-0 place-items-center border border-solid border-[color:var(--border)] rounded-full bg-[var(--secondary)] text-[color:var(--on-secondary)] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]"><AppIcon name="user" width="18" height="18" /></span>
                <div className="flex min-w-0 max-w-[190px] flex-col gap-[2px] [@media(max-width:1100px)]:hidden">
                  <strong className="truncate text-[color:var(--text)] text-[12px] font-[600] leading-[1.6] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]" title={name}>{name}</strong>
                  <span className="truncate text-[color:var(--text-muted)] text-[11px] leading-[1.6] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]" title={user.email ?? undefined}>{user.email || "Học viên"}</span>
                </div>
              </div>
            )}
            <FoundationThemeToggle />
            {user && onLogout && (
              <button type="button" className="inline-flex min-w-[40px] min-h-[40px] shrink-0 items-center justify-center gap-[8px] px-[12px] py-[8px] border border-solid border-[color:var(--control-border)] rounded-[6px] bg-[var(--surface)] text-[color:var(--text-muted)] text-[12px] leading-[1.5] [&:hover]:border-[color:var(--danger)] [&:hover]:bg-[var(--danger-surface)] [&:hover]:text-[color:var(--danger)] [@media(max-width:900px)]:px-[8px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]" onClick={() => void onLogout()}
                aria-label="Đăng xuất" title="Đăng xuất">
                <AppIcon name="logout" width="18" height="18" />
                <span className="[@media(max-width:900px)]:hidden">Đăng xuất</span>
              </button>
            )}
          </div>
        </div>
        {user && (
          <div className="[border-top:1px_solid_var(--border)] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]">
            <nav className={`${foundationClasses.container} ${s.navigation} flex items-stretch gap-[8px] py-[8px] [@media(max-width:600px)]:gap-[6px] [@media(max-width:600px)]:py-[9px]`} aria-label="Điều hướng học viên">
              {navigation.map(({ href, label, icon }) => {
                const active = href === "/student" ? pathname === href : pathname.startsWith(href);
                return (
                  <Link key={href} href={href} className={`${s.navLink} inline-flex min-h-[40px] items-center justify-center gap-[8px] px-[16px] py-[9px] border border-solid border-transparent rounded-[8px] text-[12px] font-[500] leading-[1.6] [@media(max-width:600px)_and_(width>380px)]:px-[10px] [@media(max-width:600px)_and_(width>380px)]:text-[11px] [@media(max-width:600px)]:flex-1 [@media(max-width:600px)]:text-center [@media(max-width:380px)]:px-[8px] [@media(max-width:380px)]:text-[10px] [&:hover]:bg-[var(--surface-hover)] aria-[current=page]:bg-[var(--secondary)] [&[aria-current=page]:hover]:bg-[var(--secondary)] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]`} aria-current={active ? "page" : undefined}>
                    <AppIcon name={icon} className="shrink-0 [@media(max-width:600px)]:hidden" width="18" height="18" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      <main id="noi-dung-hoc-vien" data-centered={centered ? "true" : undefined} className={["group/student-shell relative [flex:1] isolate overflow-clip [font-family:var(--font-be-vietnam-pro),Arial,Helvetica,sans-serif]", centered ? "grid items-center px-0 py-[64px] [@media(max-width:900px)_and_(width>600px)]:pt-[32px] [@media(max-width:900px)_and_(width>600px)]:pb-[40px] [@media(max-width:600px)]:py-[40px]" : "px-0 pt-[40px] pb-[56px] [@media(max-width:900px)_and_(width>600px)]:pt-[32px] [@media(max-width:900px)_and_(width>600px)]:pb-[40px] [@media(max-width:600px)]:pt-[28px] [@media(max-width:600px)]:pb-[36px]"].join(" ")} tabIndex={-1}>
        <span className={`${foundationClasses.corner} ${foundationClasses.cornerTop}`} aria-hidden="true" />
        <span className={`${foundationClasses.corner} ${foundationClasses.cornerBottom}`} aria-hidden="true" />
        <div className={foundationClasses.container}>{children}</div>
      </main>
      <FoundationFooter />
    </FoundationTheme>
  );
}

export function StudentThemeStatus({ loading = false, error = false, title, description, onRetry, icon = "info", headingAs = "h3", children }: {
  loading?: boolean;
  error?: boolean;
  title: string;
  description?: string;
  onRetry?: () => void;
  icon?: IconName;
  headingAs?: "h1" | "h3";
  children?: ReactNode;
}) {
  const Heading = headingAs;
  return (
    <div className={["flex min-w-0 flex-col items-center justify-center gap-[12px] px-[24px] py-[32px] border border-solid rounded-[16px] bg-[var(--surface)] text-center [@media(max-width:600px)]:px-[18px] [@media(max-width:600px)]:py-[28px] group-data-[centered=true]/student-shell:w-[min(520px,100%)] group-data-[centered=true]/student-shell:mx-auto group-data-[centered=true]/student-shell:[@media(width>600px)]:px-[28px] group-data-[centered=true]/student-shell:[@media(width>600px)]:py-[40px] group-data-[centered=true]/student-shell:[@media(max-width:600px)]:px-[22px] group-data-[centered=true]/student-shell:[@media(max-width:600px)]:py-[32px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]", error ? "border-[color:var(--control-border)]" : "border-[color:var(--border)]"].join(" ")} role={loading ? "status" : error ? "alert" : undefined} aria-busy={loading}>
      <span className={["grid size-[48px] shrink-0 place-items-center rounded-[12px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]", error ? "bg-[var(--danger-surface)] text-[color:var(--danger)]" : "bg-[var(--secondary)] text-[color:var(--on-secondary)]"].join(" ")}>
        {loading ? <span className={`${s.spinner} size-[22px] border-2 border-solid border-current [border-right-color:transparent] rounded-full`} aria-hidden="true" /> : <AppIcon name={icon} width="24" height="24" />}
      </span>
      <Heading className="m-0 text-[color:var(--text)] text-[15px] font-[600] leading-[1.6] [overflow-wrap:anywhere] group-data-[centered=true]/student-shell:leading-[1.5] group-data-[centered=true]/student-shell:[@media(width>600px)]:text-[23px] group-data-[centered=true]/student-shell:[@media(max-width:600px)]:text-[20px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]">{title}</Heading>
      {description && <p className="max-w-[380px] m-0 text-[color:var(--text-muted)] text-[12px] leading-[1.9] [overflow-wrap:anywhere] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]">{description}</p>}
      {onRetry && <button type="button" onClick={onRetry} className="inline-flex min-h-[40px] items-center justify-center gap-[8px] mt-[4px] px-[16px] py-[9px] border border-solid border-[color:var(--primary)] rounded-[8px] bg-[var(--primary)] text-[color:var(--on-primary)] text-[12px] font-[600] leading-[1.6] [&:hover]:border-[color:var(--primary-hover)] [&:hover]:bg-[var(--primary-hover)] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]">Thử lại<AppIcon name="replay" width="16" height="16" /></button>}
      {children}
    </div>
  );
}
