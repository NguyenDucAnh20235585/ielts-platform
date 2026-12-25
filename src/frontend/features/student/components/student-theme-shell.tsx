"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { FoundationFooter } from "@/frontend/features/foundation/foundation-footer";
import { FoundationTheme, FoundationThemeToggle } from "@/frontend/features/foundation/foundation-theme";
import { foundationClasses } from "@/frontend/features/foundation/foundation-primitives";
import { AppIcon, type IconName } from "@/frontend/components/ui/icons";
import type { StudentUser } from "../types";
import s from "./student-theme-shell.module.css";

const navigation = [
  { href: "/student", label: "Tổng quan" },
  { href: "/student/tests", label: "Thư viện đề" },
  { href: "/student/history", label: "Lịch sử làm bài" },
];

// Pages opt in to this shell individually while the student UI is migrated.
export function StudentThemeShell({ children, user, onLogout, centered = false }: {
  children: ReactNode;
  user?: StudentUser;
  onLogout?: () => Promise<void>;
  centered?: boolean;
}) {
  const pathname = usePathname();
  const accountMenuRef = useRef<HTMLDetailsElement>(null);

  function closeAccountMenu() {
    if (accountMenuRef.current) {
      accountMenuRef.current.open = false;
    }
  }

  useEffect(() => {
    const menu = accountMenuRef.current;

    if (menu) {
      menu.open = false;
    }

    function handlePointerDown(event: PointerEvent) {
      const current = accountMenuRef.current;

      if (
        current?.open &&
        event.target instanceof Node &&
        !current.contains(event.target)
      ) {
        current.open = false;
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      const current = accountMenuRef.current;

      if (event.key === "Escape" && current?.open) {
        current.open = false;
        current.querySelector("summary")?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [pathname]);
  const name = user?.profile.display_name || user?.email?.split("@")[0] || "Học viên";

  return (
    <FoundationTheme>
      <a className={foundationClasses.skipLink} href="#noi-dung-hoc-vien">Chuyển đến nội dung chính</a>
      <header
        className="sticky top-0 z-[9] shrink-0 border-b border-solid border-[color:var(--border)] bg-[var(--surface)]"
      >
        <div
          className={`${foundationClasses.container} flex h-16 min-w-0 items-center justify-between gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-6`}
        >
          <Link
            href="/"
            aria-label="Ms Chau’s IELTS — Trang chủ"
            className="min-w-0 truncate [font-family:var(--serif)] text-[clamp(15px,4.5vw,21px)] font-bold tracking-[-0.5px] leading-[1.3] lg:justify-self-start"
          >
            Ms Chau’s IELTS
          </Link>

          {user && (
            <nav
              className={`${s.navigation} hidden h-full items-stretch gap-6 lg:flex`}
              aria-label="Điều hướng học viên"
            >
              {navigation.map(({ href, label }) => {
                const active =
                  pathname === href ||
                  (href !== "/student" && pathname.startsWith(`${href}/`));

                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`${s.navLink} inline-flex items-center whitespace-nowrap border-b-2 border-solid border-transparent px-1 text-[14px] font-medium aria-[current=page]:border-[color:var(--primary)] motion-safe:transition-colors motion-safe:duration-[180ms]`}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>
          )}

          <div className="flex shrink-0 items-center gap-2 lg:col-start-3 lg:justify-self-end">
            <div className={s.themeControl}>
              <FoundationThemeToggle />
            </div>

            {user && (
              <details
                ref={accountMenuRef}
                className="relative shrink-0"
                onBlur={(event) => {
                  if (
                    event.relatedTarget instanceof Node &&
                    !event.currentTarget.contains(event.relatedTarget)
                  ) {
                    event.currentTarget.open = false;
                  }
                }}
              >
                <summary
                  className={`${s.accountTrigger} flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-md px-1`}
                  aria-label="Menu học viên"
                  title="Menu học viên"
                >
                  <span className="hidden size-9 place-items-center rounded-full bg-[var(--secondary)] text-[14px] font-semibold text-[color:var(--on-secondary)] lg:grid">
                    {name.trim().charAt(0).toUpperCase() || "H"}
                  </span>

                  <svg
                    className="hidden shrink-0 text-[color:var(--text-muted)] lg:block"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>

                  <span className="grid size-9 place-items-center text-[color:var(--text)] lg:hidden">
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                  </span>
                </summary>

                <div
                  className={`${s.accountPanel} absolute right-0 top-full mt-2 rounded-lg border border-solid border-[color:var(--border)] bg-[var(--surface)] p-2 text-[color:var(--text)]`}
                >
                  <div className="min-w-0 px-3 py-3">
                    <p className="m-0 break-words text-[14px] font-semibold leading-[1.5]">
                      {name}
                    </p>

                    <p className="mb-0 mt-1 break-all text-[12px] leading-[1.6] text-[color:var(--text-muted)]">
                      {user.email || "Học viên"}
                    </p>
                  </div>

                  <nav
                    className={`${s.navigation} flex flex-col gap-1 border-t border-solid border-[color:var(--border)] py-2 lg:hidden`}
                    aria-label="Điều hướng học viên"
                  >
                    {navigation.map(({ href, label }) => {
                      const active =
                        pathname === href ||
                        (href !== "/student" && pathname.startsWith(`${href}/`));

                      return (
                        <Link
                          key={href}
                          href={href}
                          onClick={closeAccountMenu}
                          aria-current={active ? "page" : undefined}
                          className={`${s.navLink} flex min-h-[44px] items-center rounded-md px-3 text-[14px] hover:bg-[var(--surface-hover)] aria-[current=page]:bg-[var(--secondary)]`}
                        >
                          {label}
                        </Link>
                      );
                    })}
                  </nav>

                  {user.role === "ADMIN" && (
                    <div className="border-t border-solid border-[color:var(--border)] py-2">
                      <Link
                        href="/admin"
                        onClick={closeAccountMenu}
                        className="flex min-h-[44px] items-center rounded-md px-3 text-[14px] hover:bg-[var(--surface-hover)]"
                      >
                        Quản trị
                      </Link>
                    </div>
                  )}

                  {onLogout && (
                    <div className="border-t border-solid border-[color:var(--border)] pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          closeAccountMenu();
                          void onLogout();
                        }}
                        className="flex min-h-[44px] w-full items-center gap-3 rounded-md bg-transparent px-3 text-left text-[14px] text-[color:var(--text-muted)] hover:bg-[var(--danger-surface)] hover:text-[color:var(--danger)]"
                      >
                        <AppIcon name="logout" width="18" height="18" />
                        Đăng xuất
                      </button>
                    </div>
                  )}
                </div>
              </details>
            )}
          </div>
        </div>
      </header>

      <main id="noi-dung-hoc-vien" data-centered={centered ? "true" : undefined} className={["group/student-shell relative scroll-mt-[80px] [flex:1] isolate overflow-clip [font-family:inherit]", centered ? "grid items-center px-0 py-[64px] [@media(max-width:900px)_and_(width>600px)]:pt-[32px] [@media(max-width:900px)_and_(width>600px)]:pb-[40px] [@media(max-width:600px)]:py-[40px]" : "px-0 pt-[40px] pb-[56px] [@media(max-width:900px)_and_(width>600px)]:pt-[32px] [@media(max-width:900px)_and_(width>600px)]:pb-[40px] [@media(max-width:600px)]:pt-[28px] [@media(max-width:600px)]:pb-[36px]"].join(" ")} tabIndex={-1}>
        <div className={foundationClasses.container}>{children}</div>
      </main>
      <FoundationFooter />
    </FoundationTheme>
  );
}

function LoadingBook() {
  return (
    <svg
      className={s.loadingBook} data-quiet-loading="true"
      viewBox="0 0 100 100"
      width="88"
      height="88"
      fill="none"
      aria-hidden="true"
    >
      <ellipse
        className={s.bookShadow}
        cx="50"
        cy="74"
        rx="29"
        ry="4"
        fill="currentColor"
        opacity=".12"
      />

      <g className={s.bookMotion}>
        <path
          d="M50 23C38 13 23 14 12 18V59C26 55 39 56 50 65C61 56 74 55 88 59V18C77 14 62 13 50 23Z"
          fill="var(--surface)"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        <path
          d="M50 23V65"
          stroke="currentColor"
          strokeWidth="2"
        />

        <path
          d="M22 28Q32 26 41 32M22 36Q32 34 41 40M22 44Q32 42 41 48M59 32Q69 26 78 28M59 40Q69 34 78 36M59 48Q69 42 78 44"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          opacity=".55"
        />

        <g className={s.turningPage}>
          <path
            d="M50 23Q69 8 86 15L86 56Q66 49 50 65Z"
            fill="var(--surface)"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          <path
            d="M59 29Q68 22 78 24M59 37Q68 30 78 32"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity=".5"
          />
        </g>
      </g>

      <g className={s.loadingDots} fill="currentColor">
        <circle cx="40" cy="90" r="2.6" />
        <circle cx="50" cy="90" r="2.6" />
        <circle cx="60" cy="90" r="2.6" />
      </g>
    </svg>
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
    <div className={["flex min-w-0 flex-col items-center justify-center gap-[12px] px-[24px] py-[32px] border border-solid rounded-[16px] text-center [@media(max-width:600px)]:px-[18px] [@media(max-width:600px)]:py-[28px] group-data-[centered=true]/student-shell:w-[min(520px,100%)] group-data-[centered=true]/student-shell:mx-auto group-data-[centered=true]/student-shell:[@media(width>600px)]:px-[28px] group-data-[centered=true]/student-shell:[@media(width>600px)]:py-[40px] group-data-[centered=true]/student-shell:[@media(max-width:600px)]:px-[22px] group-data-[centered=true]/student-shell:[@media(max-width:600px)]:py-[32px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]", loading ? "border-transparent bg-transparent" : error ? "border-[color:var(--control-border)] bg-[var(--surface)]" : "border-[color:var(--border)] bg-[var(--surface)]"].join(" ")} role={loading ? "status" : error ? "alert" : undefined} aria-busy={loading}>
      {loading ? (
        <LoadingBook />
      ) : (
        <span className={["grid size-[48px] shrink-0 place-items-center rounded-[12px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]", error ? "bg-[var(--danger-surface)] text-[color:var(--danger)]" : "bg-[var(--secondary)] text-[color:var(--on-secondary)]"].join(" ")}>
          <AppIcon name={icon} width="24" height="24" />
        </span>
      )}
      <Heading className="m-0 text-[color:var(--text)] text-[15px] font-[600] leading-[1.6] [overflow-wrap:anywhere] group-data-[centered=true]/student-shell:leading-[1.5] group-data-[centered=true]/student-shell:[@media(width>600px)]:text-[23px] group-data-[centered=true]/student-shell:[@media(max-width:600px)]:text-[20px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]">{title}</Heading>
      {description && <p className="max-w-[380px] m-0 text-[color:var(--text-muted)] text-[12px] leading-[1.9] [overflow-wrap:anywhere] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]">{description}</p>}
      {onRetry && <button type="button" onClick={onRetry} className="inline-flex min-h-[40px] items-center justify-center gap-[8px] mt-[4px] px-[16px] py-[9px] border border-solid border-[color:var(--primary)] rounded-[8px] bg-[var(--primary)] text-[color:var(--on-primary)] text-[12px] font-[600] leading-[1.6] [&:hover]:border-[color:var(--primary-hover)] [&:hover]:bg-[var(--primary-hover)] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]">Thử lại<AppIcon name="replay" width="16" height="16" /></button>}
      {children}
    </div>
  );
}
