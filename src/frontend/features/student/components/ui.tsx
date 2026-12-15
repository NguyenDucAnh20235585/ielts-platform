import Link from "next/link";
import type { ReactNode } from "react";
import { AppIcon } from "@/frontend/components/ui/icons";
import { skillLabel } from "../format";
import type { Paginated, Skill } from "../types";

// Admin still supplies --navy, --teal, --muted and --line outside FoundationTheme.
const themeTransition = "motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]";
const focusRing = "focus-visible:[outline:3px_solid_var(--brand-accent,var(--teal))]! focus-visible:[outline-offset:5px]!";
const primaryColors = "bg-[var(--primary,var(--navy))] text-[color:var(--on-primary,var(--background))]";
const secondaryColors = "bg-[var(--secondary,var(--line))] text-[color:var(--on-secondary,var(--teal))]";
const mutedText = "text-[color:var(--text-muted,var(--muted))]";
const panelClassName = `min-w-0 border border-solid border-[color:var(--border,var(--line))] bg-[var(--surface,var(--background))] ${themeTransition}`;

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="Ms Chau’s IELTS — Trang chủ"
      className={[
        "inline-flex min-w-0 items-center gap-[9px] whitespace-nowrap text-[color:var(--text,var(--navy))]!",
        "before:h-[28px] before:w-[3px] before:shrink-0 before:bg-[var(--primary,var(--navy))] before:content-['']",
        focusRing,
        themeTransition,
      ].join(" ")}
    >
      <span className="flex min-w-0 flex-col">
        <strong className="[font-family:var(--serif,serif)] text-[17px] font-[700] tracking-[-0.4px] leading-[25px]">
          Ms Chau’s IELTS
        </strong>
        {!compact && (
          <small className={`text-[9px] tracking-[0.3px] leading-[16px] ${mutedText}`}>READING &amp; LISTENING</small>
        )}
      </span>
    </Link>
  );
}

export function Badge({ children, teal = false, dark = false }: { children: ReactNode; teal?: boolean; dark?: boolean }) {
  const colors = dark ? primaryColors : teal ? secondaryColors : "bg-[var(--surface-hover,var(--background))] text-[color:var(--text,var(--navy))]";

  return (
    <span
      className={[
        "inline-flex shrink-0 items-center gap-[5px] rounded-[7px] px-[9px] py-[3px] text-[11px] font-[500] leading-[19px] whitespace-nowrap [&>svg]:shrink-0",
        "[@media(max-width:639px)]:px-[7px] [@media(max-width:639px)]:text-[10px]",
        colors,
        themeTransition,
      ].join(" ")}
    >
      {children}
    </span>
  );
}

export function SkillBadge({ type }: { type: Skill }) {
  const listening = type === "LISTENING";
  return (
    <Badge teal={listening}>
      <AppIcon name={listening ? "headphones" : "book"} width="15" height="15" />
      {skillLabel(type)}
    </Badge>
  );
}

export function StatusPanel({ loading = false, title, description, onRetry, children }: {
  loading?: boolean;
  title?: string;
  description?: string;
  onRetry?: () => void;
  children?: ReactNode;
}) {
  return (
    <div
      role={loading ? "status" : undefined}
      aria-busy={loading}
      className={[
        panelClassName,
        "flex min-h-[250px] flex-col items-center justify-center gap-[16px] rounded-[16px] px-[24px] py-[40px] text-center text-[color:var(--text,var(--foreground))]",
        "[@media(max-width:600px)]:px-[18px] [@media(max-width:600px)]:py-[28px]",
      ].join(" ")}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="size-[30px] rounded-full border-[3px] border-solid border-[color:var(--border,var(--line))] border-t-[color:var(--primary,var(--teal))] motion-safe:animate-spin motion-safe:[animation-duration:800ms]"
        />
      ) : (
        <span className={`grid size-[52px] place-items-center rounded-[14px] ${secondaryColors} ${themeTransition}`}>
          <AppIcon name="info" width="26" height="26" />
        </span>
      )}
      <h2 className="m-0 text-[21px] font-[700] leading-[1.5] [overflow-wrap:anywhere] [@media(max-width:600px)]:text-[18px]">
        {title ?? (loading ? "Đang tải…" : "Chưa có dữ liệu")}
      </h2>
      {description && <p className={`m-0 max-w-[520px] text-[14px] leading-[1.6] [overflow-wrap:anywhere] ${mutedText}`}>{description}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={[
            "inline-flex min-h-[44px] items-center justify-center gap-[8px] rounded-[8px] px-[22px] py-[11px] text-[13px]! font-[600]! leading-[20px]!",
            "[&:hover]:bg-[var(--primary-hover,var(--teal))]",
            primaryColors,
            focusRing,
            themeTransition,
          ].join(" ")}
        >
          Thử lại<AppIcon name="replay" width="16" height="16" />
        </button>
      )}
      {children}
    </div>
  );
}

export function Notice({ children, danger = false }: { children: ReactNode; danger?: boolean }) {
  return (
    <div
      role={danger ? "alert" : "status"}
      className={[
        "my-[16px] flex min-w-0 items-start gap-[10px] rounded-[10px] border border-solid px-[16px] py-[14px] text-[13px] leading-[1.7] [overflow-wrap:anywhere]",
        danger
          ? "border-[color:var(--danger,currentColor)] bg-[var(--danger-surface,var(--background))] text-[color:var(--danger,var(--foreground))]"
          : `border-[color:var(--border,var(--line))] ${secondaryColors}`,
        themeTransition,
      ].join(" ")}
    >
      <AppIcon name="info" className="mt-[2px] shrink-0" />
      {children}
    </div>
  );
}

const pageButtonClassName = [
  "inline-grid h-[36px] min-w-[34px] place-items-center rounded-[7px] px-[6px] py-[4px] text-[12px]! font-[600]! leading-[1.6]!",
  "bg-[var(--surface-hover,var(--line))] text-[color:var(--text,var(--navy))] disabled:cursor-not-allowed! disabled:opacity-50",
  "[&:enabled:not([aria-current]):hover]:bg-[var(--secondary,var(--background))] [&:enabled:not([aria-current]):hover]:text-[color:var(--brand-accent,var(--teal))]",
  "aria-[current=page]:bg-[var(--primary,var(--navy))] aria-[current=page]:text-[color:var(--on-primary,var(--background))]",
  "[@media(max-width:639px)]:h-[35px] [@media(max-width:639px)]:min-w-[31px]",
  focusRing,
  themeTransition,
].join(" ");

export function Pagination({ pagination, onPage }: {
  pagination: Paginated<unknown>["pagination"];
  onPage: (page: number) => void;
}) {
  const { page, limit, total, total_pages } = pagination;
  if (!total) return null;
  const pages = [...new Set([1, page - 1, page, page + 1, total_pages])]
    .filter((number) => number >= 1 && number <= total_pages)
    .sort((a, b) => a - b);

  return (
    <div
      className={[
        panelClassName,
        mutedText,
        "mt-[26px] flex flex-wrap items-center justify-between gap-[16px] rounded-[13px] p-[18px] text-[12px] leading-[1.6]",
        "[@media(max-width:639px)]:justify-center [@media(max-width:639px)]:gap-[12px] [@media(max-width:639px)]:p-[14px] [@media(max-width:639px)]:text-[10px]",
      ].join(" ")}
    >
      <span className="[@media(max-width:639px)]:w-full [@media(max-width:639px)]:text-center [&_strong]:text-[color:var(--text,var(--navy))] [&_strong]:font-[600]">
        Hiển thị <strong>{(page - 1) * limit + 1}–{Math.min(page * limit, total)}</strong> trong <strong>{total}</strong>
      </span>
      <nav aria-label="Phân trang" className="flex max-w-full flex-wrap items-center justify-center gap-[5px]">
        <button type="button" className={pageButtonClassName} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Trang trước">
          <AppIcon name="back" width="16" height="16" />
        </button>
        {pages.map((number, index) => (
          <span key={number} className="inline-flex items-center gap-[5px]">
            {index > 0 && number > pages[index - 1] + 1 && <span className="px-[4px]" aria-hidden="true">…</span>}
            <button
              type="button"
              className={pageButtonClassName}
              aria-label={`Trang ${number}`}
              aria-current={page === number ? "page" : undefined}
              onClick={() => onPage(number)}
            >
              {number}
            </button>
          </span>
        ))}
        <button type="button" className={pageButtonClassName} disabled={page >= total_pages} onClick={() => onPage(page + 1)} aria-label="Trang sau">
          <AppIcon name="arrow" width="16" height="16" />
        </button>
      </nav>
      <span className="whitespace-nowrap [@media(max-width:639px)]:hidden">Trang {page} / {total_pages}</span>
    </div>
  );
}
