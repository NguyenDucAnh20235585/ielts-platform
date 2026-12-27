import type { ReactNode } from "react";
import { FoundationThemeToggle } from "@/frontend/features/foundation/foundation-theme";
import { AppIcon } from "@/frontend/components/ui/icons";
import { clockLabel, modeLabel } from "../../format";
import type { useAttempt } from "../../state/use-attempt";

type AttemptState = ReturnType<typeof useAttempt>;

export function WorkspaceHeader({
  data,
  attempt,
  disabled,
  saveLabel,
  setSubmitOpen,
  displaySettings
}: {
  data: Pick<NonNullable<AttemptState["payload"]>, "test_version" | "attempt">;
  attempt: Pick<AttemptState, "submitting" | "leave" | "remaining" | "saveState">;
  disabled: boolean;
  saveLabel: string;
  setSubmitOpen: (open: boolean) => void;
  displaySettings?: ReactNode;
}) {
  const timerWarning =
    attempt.remaining !== null && attempt.remaining < 300;

  const saveWarning =
    attempt.saveState === "error" ||
    attempt.saveState === "offline";

  return (
    <header
      data-workspace-header=""
      className="shrink-0 items-center border-b border-solid border-[color:var(--border)] bg-[var(--background)]"
    >
      <div
        data-workspace-title=""
        className="flex min-w-0 items-center gap-3"
      >
        <button
          type="button"
          className="inline-grid size-9 shrink-0 place-items-center rounded-[5px] border border-solid border-transparent bg-transparent p-0 text-[color:var(--text)] hover:border-[color:var(--brand-accent)] hover:bg-[var(--surface-hover)]"
          disabled={attempt.submitting}
          onClick={() => void attempt.leave()}
          aria-label="Về lịch sử làm bài"
          title="Về lịch sử làm bài"
        >
          <AppIcon name="back" />
        </button>

        <h1
          className="min-w-0 flex-1 truncate text-[15px] font-semibold leading-[1.5] text-[color:var(--text)]"
          title={data.test_version.title}
        >
          {data.test_version.title}
        </h1>

        <span
          data-workspace-mode-label=""
          className="shrink-0 whitespace-nowrap rounded-md border border-solid border-[color:var(--border)] bg-[var(--secondary)] px-2 py-1 text-[11px] font-medium text-[color:var(--on-secondary)]"
        >
          {modeLabel(data.attempt.mode)}
        </span>
      </div>

      <div
        data-workspace-timer=""
        className="flex min-w-0 items-center justify-center"
      >
        {attempt.remaining !== null && (
          <span
            className={[
              "flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-solid px-2 py-1",
              timerWarning
                ? "border-[color:var(--warning)] bg-[var(--warning-surface)] text-[color:var(--warning)]"
                : "border-transparent text-[color:var(--text)]"
            ].join(" ")}
          >
            <AppIcon name="clock" width="19" height="19" />
            <span className="sr-only">Thời gian còn lại</span>
            <strong className="text-[20px] font-semibold leading-[1.2] tabular-nums">
              {clockLabel(attempt.remaining)}
            </strong>
          </span>
        )}
      </div>

      <div
        data-workspace-actions=""
        className="flex min-w-0 items-center justify-end gap-3"
      >
        <span
          data-workspace-save=""
          className={[
            "inline-flex min-w-0 items-center gap-[7px] text-xs leading-[1.5]",
            saveWarning
              ? "text-[color:var(--danger)]"
              : "text-[color:var(--text-muted)] [&>svg]:text-[color:var(--primary)]"
          ].join(" ")}
          title={saveLabel}
          aria-live="polite"
        >
          <AppIcon
            name={attempt.saveState === "saved" ? "check" : "cloud"}
            width="17"
            height="17"
          />
          <span className="truncate">
            {attempt.saveState === "saved" ? "Đã lưu" : saveLabel}
          </span>
        </span>

        {displaySettings ?? <FoundationThemeToggle />}

        <WorkspaceSubmitButton
          reading
          submitting={attempt.submitting}
          disabled={disabled}
          onClick={() => setSubmitOpen(true)}
        />
      </div>
    </header>
  );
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
