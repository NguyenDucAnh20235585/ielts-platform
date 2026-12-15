"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { foundationClasses } from "@/frontend/features/foundation/foundation-primitives";
import { FoundationTheme, FoundationThemeToggle } from "@/frontend/features/foundation/foundation-theme";
import { useAdmin } from "../state/admin-context";
import { AdminIcon } from "./admin-icons";

const testLinks = [
  { skill: "", label: "Tất cả đề thi", icon: "library" },
  { skill: "READING", label: "Đề Reading", icon: "book" },
  { skill: "LISTENING", label: "Đề Listening", icon: "headphones" },
] as const;

const themeTransition = "motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]";
const menuButton = [
  "grid size-[40px] shrink-0 place-items-center rounded-[6px] border border-solid border-[color:var(--control-border)]",
  "bg-[var(--surface)] text-[color:var(--text)] hover:border-[color:var(--brand-accent)] hover:bg-[var(--surface-hover)]",
  themeTransition,
].join(" ");
const menuItem = [
  "flex min-h-[44px] items-center gap-[10px] rounded-[8px] px-[12px] py-[10px] text-[13px]! leading-[1.6]!",
  themeTransition,
].join(" ");

function SidebarContent({ skill, onClose }: { skill: string; onClose?: () => void }) {
  const pathname = usePathname();
  const { logout } = useAdmin();

  return (
    <div className="flex min-h-full flex-col px-[20px] py-[24px]">
      <div className="flex items-center justify-between gap-[10px]">
        <Link href="/" className={foundationClasses.brand} aria-label="Ms Chau’s IELTS — Trang chủ" onNavigate={onClose}>
          Ms Chau’s IELTS
        </Link>
        {onClose && (
          <button type="button" className={menuButton} aria-label="Đóng menu" onClick={onClose}>
            <AdminIcon name="close" />
          </button>
        )}
      </div>
      <span className={`mt-[14px] self-start rounded-full bg-[var(--secondary)] px-[10px] py-[4px] text-[11px] font-[600] text-[color:var(--on-secondary)] ${themeTransition}`}>
        Quản trị
      </span>

      <nav aria-label="Học thuật" className="mt-[32px]">
        <span className="block px-[12px] pb-[12px] text-[11px] font-[600] tracking-[0.8px] text-[color:var(--text-muted)] uppercase">
          Học thuật
        </span>
        <Link href="/admin/tests" onNavigate={onClose} className={`${menuItem} font-[600] hover:bg-[var(--surface-hover)]`}>
          <AdminIcon name="library" />Quản lý đề
        </Link>
        <div className="mt-[6px] ml-[12px] grid gap-[6px]">
          {testLinks.map((item) => (
            <Link
              key={item.skill}
              href={item.skill ? `/admin/tests?type=${item.skill}` : "/admin/tests"}
              onNavigate={onClose}
              aria-current={pathname === "/admin/tests" && skill === item.skill ? "page" : undefined}
              className={[
                menuItem,
                "font-[500] text-[color:var(--text-muted)]! hover:bg-[var(--surface-hover)] hover:text-[color:var(--text)]!",
                "aria-[current=page]:bg-[var(--secondary)] aria-[current=page]:font-[600] aria-[current=page]:text-[color:var(--on-secondary)]!",
              ].join(" ")}
            >
              <AdminIcon name={item.icon} />{item.label}
            </Link>
          ))}
        </div>
      </nav>

      <div className="mt-auto grid gap-[10px] pt-[36px]">
        <Link href="/student" onNavigate={onClose} className={`${menuItem} bg-[var(--surface-hover)] font-[600] text-[color:var(--on-secondary)]! hover:bg-[var(--secondary)]`}>
          <AdminIcon name="arrow" />Khu vực học viên
        </Link>
        <button
          type="button"
          className={`${menuItem} font-[600]! text-[color:var(--danger)] hover:bg-[var(--danger-surface)]`}
          onClick={() => {
            onClose?.();
            logout();
          }}
        >
          <AdminIcon name="logout" />Đăng xuất
        </button>
      </div>
    </div>
  );
}

export function AdminShell({ children, skill = "", title = "Quản lý đề" }: {
  children: ReactNode;
  skill?: string;
  title?: string;
}) {
  const { user } = useAdmin();
  const name = user.profile.display_name || user.email?.split("@")[0] || "Quản trị viên";
  const menu = useRef<HTMLDialogElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    menu.current?.close();
  }

  useEffect(() => {
    if (!menuOpen) return;
    const desktop = window.matchMedia("(width > 820px)");
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    desktop.addEventListener("change", closeMenu);
    return () => {
      desktop.removeEventListener("change", closeMenu);
      document.documentElement.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  return (
    <div className="min-h-dvh font-sans [@media(width>820px)]:pl-[240px]">
      {/* Keep the theme scoped to navigation until the catalogue and detail pages migrate. */}
      <div className="sticky top-0 z-30 [&>[data-theme]]:contents [&_:focus-visible]:outline-[color:var(--brand-accent)]! [&_:focus-visible]:outline-offset-[5px]!">
        <FoundationTheme>
          <a href="#noi-dung-quan-tri" className={`${foundationClasses.skipLink} z-[60]!`}>Chuyển đến nội dung chính</a>
          <aside
            aria-label="Điều hướng quản trị"
            className={`fixed inset-y-0 left-0 w-[240px] overflow-y-auto border-r border-solid border-[color:var(--border)] bg-[var(--surface)] [@media(max-width:820px)]:hidden ${themeTransition}`}
          >
            <SidebarContent skill={skill} />
          </aside>
          <dialog
            ref={menu}
            id="admin-menu"
            aria-label="Điều hướng quản trị"
            className={[
              "fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(320px,calc(100%_-_24px))] max-w-none overflow-y-auto overscroll-contain",
              "border-0 bg-[var(--surface)] p-0 text-[color:var(--text)] backdrop:bg-[color:color-mix(in_srgb,var(--text)_35%,transparent)]",
            ].join(" ")}
            onClose={() => setMenuOpen(false)}
            onClick={(event) => {
              if (event.target === event.currentTarget) closeMenu();
            }}
          >
            <SidebarContent skill={skill} onClose={closeMenu} />
          </dialog>

          <header className={[
            "flex min-h-[72px] items-center gap-[16px] border-b border-solid border-[color:var(--border)] bg-[var(--surface)] px-[28px] py-[12px]",
            "[@media(max-width:820px)_and_(width>560px)]:px-[20px]",
            "[@media(max-width:560px)]:min-h-[64px] [@media(max-width:560px)]:gap-[10px] [@media(max-width:560px)]:px-[14px]",
            themeTransition,
          ].join(" ")}>
            <button
              type="button"
              className={`${menuButton} [@media(width>820px)]:hidden`}
              aria-label="Mở menu"
              aria-controls="admin-menu"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              onClick={() => {
                menu.current?.showModal();
                setMenuOpen(true);
              }}
            >
              <AdminIcon name="menu" />
            </button>
            <div className="flex min-w-0 flex-1 items-center gap-[9px] text-[12px] text-[color:var(--text-muted)]">
              <span className="inline-flex items-center gap-[9px] whitespace-nowrap [@media(max-width:640px)]:hidden">
                Học thuật<AdminIcon name="chevron" width="14" height="14" />
              </span>
              <strong className="truncate text-[13px] font-[600] text-[color:var(--text)]">{title}</strong>
            </div>
            <div className="flex min-w-0 items-center gap-[12px]">
              <div className="grid min-w-0 max-w-[220px] text-right [@media(max-width:560px)]:hidden">
                <strong className="truncate text-[13px] font-[600]">{name}</strong>
                <small className="truncate text-[11px] text-[color:var(--text-muted)]">{user.email}</small>
              </div>
              <span className={`grid size-[36px] shrink-0 place-items-center rounded-full bg-[var(--primary)] text-[color:var(--on-primary)] ${themeTransition}`} title={name}>
                <AdminIcon name="user" />
              </span>
            </div>
            <FoundationThemeToggle />
          </header>
        </FoundationTheme>
      </div>
      <main
        id="noi-dung-quan-tri"
        tabIndex={-1}
        className="mx-auto grid max-w-[1600px] min-w-0 gap-[24px] p-[28px] scheme-light [@media(max-width:820px)]:gap-[20px] [@media(max-width:820px)_and_(width>560px)]:p-[20px] [@media(max-width:560px)]:p-[14px]"
      >
        {children}
      </main>
    </div>
  );
}
