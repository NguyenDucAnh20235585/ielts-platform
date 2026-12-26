import type { ReactNode } from "react";
import { FoundationThemeToggle } from "@/frontend/features/foundation/foundation-theme";

import { AppIcon } from "@/frontend/components/ui/icons";
import { clockLabel, modeLabel } from "../../format";
import type { useAttempt } from "../../state/use-attempt";

type AttemptState = ReturnType<typeof useAttempt>;


export function WorkspaceHeader({
  data, attempt, disabled, saveLabel, setSubmitOpen, displaySettings
}: {
  data: Pick<NonNullable<AttemptState["payload"]>, "test_version" | "attempt">;
  attempt: Pick<AttemptState, "submitting" | "leave" | "remaining" | "saveState">;
  disabled: boolean;
  saveLabel: string;
  setSubmitOpen: (open: boolean) => void;
  displaySettings?: ReactNode;
}) {
  const reading = data.test_version.type !== "LISTENING";
  const timerWarning = attempt.remaining !== null && attempt.remaining < 300;
  const saveWarning = attempt.saveState === "error" || attempt.saveState === "offline";

  const timer = !reading ? (
    <strong
      aria-label="Time remaining"
      className={[
        "shrink-0 whitespace-nowrap text-[20px] font-semibold leading-[1.2] tabular-nums max-[768px]:text-base",
        timerWarning
          ? "text-[color:var(--warning)]"
          : "text-[color:var(--text)]"
      ].join(" ")}
    >
      {clockLabel(attempt.remaining)}
    </strong>
  ) : (
    <span className={["flex shrink-0 items-center justify-center rounded-lg border border-solid max-[381px]:[&>svg]:w-4 motion-safe:[[data-theme-ready=true]_&]:transition-colors duration-[180ms] ease-[ease]", reading ? "gap-2 px-2 py-1" : "gap-[9px] px-3 py-[6px] max-[768px]:px-[10px] max-[768px]:py-[5px] max-[381px]:gap-[5px] max-[381px]:px-[7px]", timerWarning ? "border-[color:var(--warning)] bg-[var(--warning-surface)] text-[color:var(--warning)]" : reading ? "border-transparent bg-transparent text-[color:var(--text)]" : "border-[color:var(--border)] bg-[var(--background)] text-[color:var(--text)]"].join(" ")}>
          <AppIcon name="clock" width="19" height="19" />
          <span className="flex flex-col">
            <small className={reading ? "sr-only" : timerWarning ? "text-[11px] font-normal leading-[1.5] text-inherit" : "text-[11px] font-normal leading-[1.5] text-[color:var(--text-muted)]"}>{attempt.remaining === null ? "Thời gian" : "Còn lại"}</small><strong className="whitespace-nowrap text-[20px] font-semibold leading-[1.2] tabular-nums text-inherit max-[768px]:text-base">{clockLabel(attempt.remaining)}</strong></span>
        </span>
  );

  return <>
    <header className={["shrink-0 items-center border-b border-solid border-[color:var(--border)]", reading ? "relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] max-[768px]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] min-h-[60px] gap-4 bg-[var(--background)] px-5 py-2 max-[768px]:gap-2 max-[768px]:px-3 max-[768px]:py-[10px]" : "flex justify-between max-[768px]:flex-wrap min-h-[86px] gap-6 bg-[var(--surface)] px-7 py-[14px] max-[1201px]:gap-4 max-[1201px]:px-5 max-[768px]:gap-3 max-[768px]:px-4 max-[768px]:py-3 max-[381px]:px-3 [@media(max-height:600px)]:min-h-[68px] [@media(max-height:600px)]:py-2"].join(" ")}>
      <div className={["flex min-w-0 flex-1 items-center max-[768px]:basis-full", reading ? "gap-3 max-[768px]:col-span-2" : "gap-[14px] max-[1201px]:gap-[10px] max-[768px]:gap-3"].join(" ")}>
        <button type="button" className={["inline-grid shrink-0 place-items-center border border-solid p-0 text-[color:var(--text)] hover:border-[color:var(--brand-accent)] hover:bg-[var(--surface-hover)] hover:text-[color:var(--brand-accent)]", reading ? "size-9 rounded-[5px] border-transparent bg-transparent" : "size-10 rounded-lg border-[color:var(--control-border)] bg-[var(--surface)]"].join(" ")} disabled={attempt.submitting} onClick={() => void attempt.leave()} aria-label="Về lịch sử làm bài" title="Về lịch sử làm bài"><AppIcon name="back" /></button>
        <div className={["min-w-0 max-[768px]:flex-1", reading ? "flex-1" : "flex flex-col items-start gap-[6px]"].join(" ")}>
          <span className={["", reading ? "hidden" : "inline-flex shrink-0 items-center gap-[10px] font-[family-name:var(--serif)] text-[21px] font-bold leading-[1.3] tracking-[-0.6px] max-[901px]:text-[20px] max-[381px]:text-[18px] before:h-[23px] before:w-[3px] before:bg-[var(--primary)] before:content-['']"].join(" ")}>Ms Chau’s IELTS</span>
          <h1 className={["w-full max-w-[560px] truncate leading-[1.5] max-[768px]:max-w-none", reading ? "text-[15px] font-semibold text-[color:var(--text)]" : "text-[13px] font-medium text-[color:var(--text-muted)] max-[768px]:text-xs"].join(" ")} title={data.test_version.title}>{data.test_version.title}</h1>
        </div>
        <span className={["shrink-0 whitespace-nowrap font-medium leading-[1.4] motion-safe:[[data-theme-ready=true]_&]:transition-colors duration-[180ms] ease-[ease]", reading ? "hidden" : "rounded-md border border-solid border-[color:var(--border)] bg-[var(--secondary)] px-[10px] py-[5px] text-[11px] text-[color:var(--on-secondary)] max-[901px]:px-2 max-[381px]:px-[7px] max-[381px]:py-1"].join(" ")}>{modeLabel(data.attempt.mode)}</span>
      </div>
      {reading && (
        <div className="flex min-w-0 items-center justify-center">
          {attempt.remaining !== null && timer}
        </div>
      )}
      <div className={["flex items-center", reading ? "min-w-0 justify-end gap-3 max-[768px]:gap-2" : "shrink-0 gap-4 max-[1201px]:gap-[10px] max-[381px]:gap-2 max-[768px]:w-full max-[768px]:justify-between"].join(" ")}>
        {!reading && attempt.remaining !== null && timer}
        <span className={["inline-flex max-w-[200px] items-center gap-[7px] text-xs font-normal leading-[1.5] max-[1201px]:max-w-[140px] max-[901px]:w-[22px] max-[768px]:w-auto max-[768px]:min-w-0 max-[768px]:max-w-none max-[768px]:flex-1 max-[768px]:gap-[5px] max-[768px]:text-[11px] max-[381px]:[&>svg]:hidden motion-safe:[[data-theme-ready=true]_&]:transition-colors duration-[180ms] ease-[ease]", saveWarning ? "text-[color:var(--danger)] [&>svg]:text-[color:var(--danger)]" : "text-[color:var(--text-muted)] [&>svg]:text-[color:var(--primary)]"].join(" ")} title={saveLabel} aria-live="polite">
          <AppIcon name={attempt.saveState === "saved" ? "check" : "cloud"} width="17" height="17" /><span className="min-w-0 max-[901px]:sr-only max-[768px]:not-sr-only max-[768px]:whitespace-normal">{displaySettings && attempt.saveState === "saved" ? "Đã lưu" : saveLabel}</span>
        </span>
        {displaySettings}
        {!reading && <FoundationThemeToggle />}
        {!reading && (
          <WorkspaceSubmitButton
            reading={false}
            submitting={attempt.submitting}
            disabled={disabled}
            onClick={() => setSubmitOpen(true)}
          />
        )}
      </div>
    </header>
  </>;
}


export function WorkspaceSubmitButton({
  reading, submitting, disabled, onClick
}: {
  reading: boolean;
  submitting: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className={["inline-flex shrink-0 items-center justify-center gap-[9px] border border-solid border-[color:color-mix(in_srgb,var(--primary)_94%,black)] bg-[color-mix(in_srgb,var(--primary)_94%,black)] text-sm font-bold leading-[1.5] text-[color:var(--on-primary)] enabled:hover:border-[color:var(--primary-hover)] enabled:hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-60 max-[768px]:gap-[7px] max-[768px]:text-xs", reading ? "min-h-[38px] rounded-[5px] px-[14px] py-[7px]" : "min-h-[42px] rounded-lg px-4 py-[10px] max-[768px]:px-3 max-[381px]:px-[10px]"].join(" ")} disabled={disabled} onClick={onClick}>{submitting ? "Đang nộp…" : "Nộp bài"}<AppIcon name="arrow" width="17" height="17" /></button>
  );
}
