import type { ReactNode } from "react";
import { AdminIcon } from "./admin-icons";

export const themeTransition =
  "motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]";
export const panel = `min-w-0 rounded-[14px] border border-solid border-[color:var(--border)] bg-[var(--surface)] p-[24px] [@media(max-width:560px)]:p-[18px] ${themeTransition}`;
export const muted = "text-[12px] leading-[1.7] text-[color:var(--text-muted)]";
export const scrollPane =
  "min-h-0 min-w-0 overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:var(--control-border)_transparent]";

const button = [
  "inline-flex items-center justify-center gap-[8px] rounded-[8px] border border-solid font-[600]! leading-[1.6]! whitespace-nowrap",
  "disabled:cursor-not-allowed! disabled:opacity-50",
  themeTransition,
].join(" ");
const action = `${button} min-h-[44px] px-[16px] py-[10px] text-[13px]!`;
const smallAction = `${button} min-h-[36px] px-[10px] py-[7px] text-[12px]!`;
const primaryColors =
  "border-[color:var(--primary)] bg-[var(--primary)] text-[color:var(--on-primary)]! enabled:hover:border-[color:var(--primary-hover)] enabled:hover:bg-[var(--primary-hover)]";
const secondaryColors =
  "border-[color:var(--control-border)] bg-[var(--surface)] text-[color:var(--text)]! hover:not-disabled:border-[color:var(--brand-accent)] hover:not-disabled:bg-[var(--surface-hover)]";

export const primaryButton = `${action} ${primaryColors}`;
export const secondaryButton = `${action} ${secondaryColors}`;
export const smallPrimary = `${smallAction} ${primaryColors}`;
export const smallSecondary = `${smallAction} ${secondaryColors}`;
export const textButton =
  "inline-flex min-h-[34px] w-fit items-center gap-[6px] rounded-[4px] text-[12px]! font-[600]! leading-[1.6]! text-[color:var(--primary)]! hover:underline! hover:underline-offset-4";
export const iconButton = `grid size-[34px] shrink-0 place-items-center rounded-[6px] text-[color:var(--text-muted)] enabled:hover:bg-[var(--surface-hover)] enabled:hover:text-[color:var(--primary)] ${themeTransition}`;
export const tabButton = [
  "inline-flex min-h-[36px] shrink-0 items-center justify-center gap-[6px] rounded-[7px] border border-solid border-transparent px-[12px] py-[8px]",
  "text-[12px]! font-[600]! leading-[1.6]! text-[color:var(--text-muted)] enabled:hover:text-[color:var(--text)]",
  "aria-pressed:bg-[var(--secondary)] aria-pressed:text-[color:var(--on-secondary)] aria-selected:bg-[var(--secondary)] aria-selected:text-[color:var(--on-secondary)]",
  themeTransition,
].join(" ");

export const fields = "flex min-w-0 flex-col gap-[20px]";
export const field = [
  "flex min-w-0 flex-col gap-[8px] text-[13px] font-[500] [&>span]:flex [&>span]:items-center [&>span]:gap-[5px] [&_b]:text-[color:var(--danger)]",
  "[&_small]:text-[11px] [&_small]:font-[400] [&_small]:leading-[1.7] [&_small]:text-[color:var(--text-muted)] [&>span>small]:ml-auto",
].join(" ");
export const control = [
  "min-h-[44px] w-full min-w-0 rounded-[8px] border border-solid border-[color:var(--control-border)] bg-[var(--background)] px-[12px] py-[10px]",
  "text-[13px]! font-[400]! leading-[1.6]! text-[color:var(--text)] placeholder:text-[color:var(--text-muted)]",
  "enabled:hover:border-[color:var(--brand-accent)] focus:border-[color:var(--brand-accent)] disabled:cursor-not-allowed disabled:border-[color:var(--border)] disabled:text-[color:var(--text-muted)]",
  "[&:is(textarea)]:resize-y [&:is(select):enabled]:cursor-pointer",
  themeTransition,
].join(" ");
export const checkbox =
  "flex cursor-pointer items-start gap-[9px] text-[12px] leading-[1.7] [&>input]:mt-[3px] [&>input]:size-[16px] [&>input]:shrink-0 [&>input]:accent-[var(--primary)] has-[:disabled]:cursor-not-allowed";
export const ruleBox = `grid min-w-0 gap-[12px] rounded-[10px] border border-solid border-[color:var(--border)] bg-[var(--background)] p-[16px] text-[13px] leading-[1.8] [&>h3]:text-[14px]! [&>h4]:font-[600] ${themeTransition}`;
export const formFooter =
  "flex flex-wrap items-center justify-end gap-[12px] [&>span]:mr-auto [@media(max-width:520px)]:[&>button]:w-full";
export const headingIcon = `grid size-[40px] shrink-0 place-items-center rounded-[9px] bg-[var(--secondary)] text-[color:var(--on-secondary)] ${themeTransition}`;

export function WorkspaceHeading({
  icon,
  number,
  title,
  description,
  children,
}: {
  icon?: "settings" | "questions" | "shield" | "book" | "headphones";
  number?: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-[12px]">
      {icon ? (
        <span className={headingIcon}>
          <AdminIcon name={icon} width="20" height="20" />
        </span>
      ) : (
        <span className="grid min-h-[40px] min-w-[40px] place-items-center rounded-[9px] bg-[var(--primary)] px-[8px] font-[600] text-[color:var(--on-primary)]">
          {number}
        </span>
      )}
      <div className="min-w-0 flex-[1_1_160px] [overflow-wrap:anywhere]">
        <h2 className="text-[20px]! font-[600]! leading-[1.5]! [@media(max-width:600px)]:text-[18px]!">{title}</h2>
        <p className={`mt-[4px]! ${muted}`}>{description}</p>
      </div>
      {children}
    </div>
  );
}

export function ReportBadge({ tone, children }: { tone: "error" | "warning" | "valid"; children: ReactNode }) {
  const colors = {
    error: "bg-[var(--danger-surface)] text-[color:var(--danger)]",
    warning: "bg-[var(--surface-hover)] text-[color:var(--text)]",
    valid: "bg-[var(--secondary)] text-[color:var(--on-secondary)]",
  };
  return (
    <span
      className={`inline-flex w-fit items-center gap-[5px] rounded-[7px] px-[9px] py-[3px] text-[11px] font-[500] leading-[19px] ${colors[tone]} ${themeTransition}`}
    >
      {children}
    </span>
  );
}
