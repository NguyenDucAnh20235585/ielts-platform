"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FoundationFooter } from "@/frontend/features/foundation/foundation-footer";
import { foundationClasses } from "@/frontend/features/foundation/foundation-primitives";
import { FoundationThemeToggle } from "@/frontend/features/foundation/foundation-theme";
import { testSkills } from "../client-types";
import { useAdmin } from "../state/admin-context";
import { AdminIcon, skillIcons } from "./admin-icons";
import { themeTransition } from "./admin-styles";

const testLinks = [
  { skill: "", label: "Tất cả đề thi", icon: "library" },
  ...testSkills.map(({ value, label }) => ({
    skill: value,
    label: "Đề " + label,
    icon: skillIcons[value],
  })),
] as const;

const menuTrigger = [
  "group inline-flex min-h-10 items-center justify-center gap-2 rounded-md",
  "hover:bg-[var(--surface-hover)] aria-expanded:bg-[var(--surface-hover)]",
  themeTransition,
].join(" ");
const menuChevron = (
  <AdminIcon
    name="chevron"
    width="14"
    height="14"
    className="hidden rotate-90 text-[color:var(--text-muted)] group-aria-expanded:-rotate-90 sm:block"
  />
);
const menuPanel = [
  "absolute top-full mt-2 max-h-[calc(100dvh_-_80px)] overflow-y-auto overscroll-contain rounded-lg p-2",
  "border border-solid border-[color:var(--border)] bg-[var(--surface)] shadow-[0_8px_24px_color-mix(in_srgb,var(--text)_8%,transparent)]",
  themeTransition,
].join(" ");
const menuItem = `flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left font-medium! ${themeTransition}`;
const menuLink = `${menuItem} hover:bg-[var(--surface-hover)] hover:text-[color:var(--primary)]!`;
const themeControl = [
  "sm:ml-auto [&>button]:border-transparent [&>button]:bg-transparent [&>button]:text-[color:var(--text-muted)]",
  "[&>button:hover]:border-transparent [&>button:hover]:bg-[var(--surface-hover)] [&>button:hover]:text-[color:var(--primary)]",
].join(" ");

function useHeaderMenu() {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;

    function closeOutside(event: Event) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) close();
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      close();
      trigger.current?.focus();
    }

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return { container, trigger, open, close, toggle: () => setOpen((value) => !value) };
}

function TestNavigation({ skill, title }: { skill?: string; title: string }) {
  const { container, trigger, open, close, toggle } = useHeaderMenu();
  const current = testLinks.find((item) => item.skill === skill);
  const label = current?.skill ? current.label : title;

  return (
    <div ref={container} className="ml-auto flex h-full items-center sm:relative sm:ml-0">
      <button
        ref={trigger}
        type="button"
        aria-label={`Điều hướng quản trị, ${label}`}
        aria-expanded={open}
        aria-controls="admin-navigation"
        className={`${menuTrigger} min-w-10 px-2 font-medium! sm:px-3`}
        onClick={toggle}
      >
        <AdminIcon name="menu" className="sm:hidden" />
        <span className="hidden sm:inline">{label}</span>
        {menuChevron}
      </button>
      <nav
        id="admin-navigation"
        aria-label="Điều hướng quản trị"
        hidden={!open}
        className={`${menuPanel} right-0 w-60 max-sm:max-w-full sm:right-auto sm:left-0`}
      >
        {testLinks.map((item) => (
          <Link
            key={item.skill}
            href={item.skill ? `/admin/tests?type=${item.skill}` : "/admin/tests"}
            onNavigate={close}
            aria-current={item === current ? "page" : undefined}
            className={`${menuLink} aria-[current=page]:bg-[var(--secondary)] aria-[current=page]:text-[color:var(--on-secondary)]!`}
          >
            <AdminIcon name={item.icon} width="18" height="18" />
            {item.label}
            {item === current && <AdminIcon name="check" width="16" height="16" className="ml-auto" />}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function AdminAccountMenu() {
  const { user, logout } = useAdmin();
  const { container, trigger, open, close, toggle } = useHeaderMenu();
  const name = user.profile.display_name?.trim() || user.email?.split("@")[0] || "Quản trị viên";

  return (
    <div ref={container} className="relative flex h-full items-center">
      <button
        ref={trigger}
        type="button"
        aria-label={`Tài khoản quản trị, ${name}`}
        aria-expanded={open}
        aria-controls="admin-account"
        className={`${menuTrigger} px-1`}
        onClick={toggle}
      >
        <span className="grid size-9 place-items-center rounded-full bg-[var(--secondary)] font-semibold text-[color:var(--on-secondary)]">
          {name.charAt(0).toUpperCase()}
        </span>
        {menuChevron}
      </button>
      <div id="admin-account" hidden={!open} className={`${menuPanel} right-0 w-[min(280px,calc(100vw_-_36px))]`}>
        <div className="mb-2 border-b border-solid border-[color:var(--border)] px-3 py-3 [overflow-wrap:anywhere]">
          <p className="font-semibold">{name}</p>
          {user.email && <p className="mt-1 text-xs text-[color:var(--text-muted)]">{user.email}</p>}
        </div>
        <Link href="/student" className={menuLink} onNavigate={close}>
          <AdminIcon name="arrow" width="18" height="18" />
          Khu vực học viên
        </Link>
        <button
          type="button"
          className={`${menuItem} text-[color:var(--text-muted)] hover:bg-[var(--danger-surface)] hover:text-[color:var(--danger)]`}
          onClick={() => {
            close();
            logout();
          }}
        >
          <AdminIcon name="logout" width="18" height="18" />
          Đăng xuất
        </button>
      </div>
    </div>
  );
}

export function AdminShell({ children, skill, title = "Quản lý đề" }: {
  children: ReactNode;
  skill?: string;
  title?: string;
}) {
  return (
    <>
      <a href="#noi-dung-quan-tri" className={`${foundationClasses.skipLink} z-[60]!`}>Chuyển đến nội dung chính</a>
      <header className={`sticky top-0 z-30 shrink-0 border-b border-solid border-[color:var(--border)] bg-[var(--surface)] ${themeTransition}`}>
        <div className={`${foundationClasses.container} relative flex h-16 items-center gap-1 sm:gap-2`}>
          <Link href="/" className={foundationClasses.brand} aria-label="Ms Chau’s IELTS — Trang chủ">
            Ms Chau’s IELTS
          </Link>
          <span aria-hidden="true" className="ml-3 hidden h-5 w-px bg-[var(--border)] sm:block" />
          <TestNavigation skill={skill} title={title} />
          <div className={themeControl}>
            <FoundationThemeToggle />
          </div>
          <AdminAccountMenu />
        </div>
      </header>
      <main
        id="noi-dung-quan-tri"
        tabIndex={-1}
        className={`${foundationClasses.container} grid min-w-0 flex-1 grid-cols-1 content-start gap-5 pt-6 pb-10 sm:gap-6 sm:pt-8 sm:pb-14`}
      >
        {children}
      </main>
      <FoundationFooter />
    </>
  );
}
