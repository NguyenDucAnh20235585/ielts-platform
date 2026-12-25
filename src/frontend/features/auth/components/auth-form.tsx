import Link from "next/link";
import type { ReactNode } from "react";
import FoundationIcon from "@/frontend/features/foundation/foundation-icons";

export const themeTransition = "motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]";
export const authInputClass = [
  "block h-[48px] w-full min-w-0 rounded-[8px] border border-solid border-[color:var(--control-border)] py-[12px] pl-[14px]",
  "text-[color:var(--text)] text-[14px]! leading-[1.5]! caret-[var(--primary)] [@media(max-width:600px)]:text-[16px]!",
  "placeholder:text-[color:var(--text-muted)] placeholder:opacity-100 [&:hover]:border-[color:var(--brand-accent)]",
  "focus-visible:border-[color:var(--brand-accent)] focus-visible:[outline:3px_solid_var(--brand-accent)] focus-visible:[outline-offset:2px]",
  "[&:-webkit-autofill]:[-webkit-text-fill-color:var(--text)]",
  themeTransition,
].join(" ");
export const surfaceInputClass = `${authInputClass} bg-[var(--surface)] [&:-webkit-autofill]:[box-shadow:0_0_0_1000px_var(--surface)_inset]`;
export const textLinkClassName = `font-[500] underline-offset-[4px] [&:hover]:underline! ${themeTransition}`;
export const accentLinkClassName = `${textLinkClassName} text-[color:var(--brand-accent)]!`;

export function AuthAccountLink({ prompt, href, label }: { prompt?: string; href: string; label: string }) {
  return (
    <p className="mt-6 mb-0 text-center text-sm leading-6 text-[color:var(--text-muted)]">
      {prompt && `${prompt} `}
      <Link href={href} className={`${accentLinkClassName} inline-block py-1`}>
        {label}
      </Link>
    </p>
  );
}

export function AuthEmailField({ autoComplete = "email", readOnly }: {
  autoComplete?: "email" | "username";
  readOnly: boolean;
}) {
  return (
    <div className="mb-5 grid gap-2">
      <label className="font-medium" htmlFor="auth-email">Email</label>
      <input
        id="auth-email"
        className={`${surfaceInputClass} pr-3.5`}
        name="email"
        type="email"
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        required
        readOnly={readOnly}
      />
    </div>
  );
}

export function AuthNotice({ children, danger = false }: { children: ReactNode; danger?: boolean }) {
  return (
    <div
      className={[
        "mb-[22px] flex items-start gap-[10px] rounded-[8px] border border-solid px-[14px] py-[12px] text-[13px] leading-[1.7] [overflow-wrap:anywhere]",
        danger
          ? "border-[color:var(--danger)] bg-[var(--danger-surface)] text-[color:var(--danger)]"
          : "border-[color:var(--border)] bg-[var(--secondary)] text-[color:var(--on-secondary)]",
        themeTransition,
      ].join(" ")}
      role={danger ? "alert" : "status"}
    >
      <FoundationIcon name={danger ? "info" : "check"} className="mt-[2px] shrink-0" width="19" height="19" />
      <p className="m-0">{children}</p>
    </div>
  );
}

export function PasswordToggle({ visible, onToggle, controls = "auth-password" }: {
  visible: boolean;
  onToggle: () => void;
  controls?: string;
}) {
  return (
    <button
      type="button"
      className={[
        "absolute top-[4px] right-[4px] grid h-[40px] w-[44px] place-items-center rounded-[5px] border-0 bg-transparent p-0 text-[color:var(--text-muted)]",
        "[&:hover]:bg-[var(--secondary)] [&:hover]:text-[color:var(--on-secondary)] focus-visible:[outline-offset:1px]!",
        themeTransition,
      ].join(" ")}
      onClick={onToggle}
      aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
      aria-controls={controls}
      aria-pressed={visible}
    >
      <FoundationIcon name={visible ? "eye-off" : "eye"} width="19" height="19" />
    </button>
  );
}

export function AuthSubmitButton({ busy, disabled, busyLabel = "Đang xử lý…", className = "text-[13px]!", children }: {
  busy: boolean;
  disabled?: boolean;
  busyLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      className={[
        "inline-flex min-h-[48px] w-full items-center justify-center gap-[10px] rounded-[8px] border border-solid border-[color:var(--primary)] bg-[var(--primary)] px-[16px] py-[12px]",
        className,
        "text-[color:var(--on-primary)] font-[600]! leading-[1.6]! [&>svg]:shrink-0",
        "[&:hover:not(:disabled)]:border-[color:var(--primary-hover)] [&:hover:not(:disabled)]:bg-[var(--primary-hover)] disabled:cursor-not-allowed! disabled:opacity-[0.65]",
        themeTransition,
      ].join(" ")}
      type="submit"
      disabled={busy || disabled}
    >
      {busy ? busyLabel : children}
      {busy ? (
        <span className="size-[17px] shrink-0 rounded-full border-2 border-solid border-current border-r-transparent motion-safe:animate-spin motion-safe:[animation-duration:800ms]" aria-hidden="true" />
      ) : <FoundationIcon name="arrow" width="18" height="18" />}
    </button>
  );
}
