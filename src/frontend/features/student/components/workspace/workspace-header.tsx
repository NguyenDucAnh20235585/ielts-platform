import { FoundationThemeToggle } from "@/frontend/features/foundation/foundation-theme";
import foundation from "@/frontend/features/foundation/foundation.module.css";
import { AppIcon } from "@/frontend/components/ui/icons";
import { clockLabel, modeLabel } from "../../format";
import type { useAttempt } from "../../state/use-attempt";

type AttemptState = ReturnType<typeof useAttempt>;
import s from "../../pages/workspace.module.css";

export function WorkspaceHeader({
  data, attempt, disabled, saveLabel, setSubmitOpen
}: {
  data: Pick<NonNullable<AttemptState["payload"]>, "test_version" | "attempt">;
  attempt: Pick<AttemptState, "submitting" | "leave" | "remaining" | "saveState">;
  disabled: boolean;
  saveLabel: string;
  setSubmitOpen: (open: boolean) => void;
}) {
  return <>
    <header className={s.workspaceHeader}>
      <div className={s.workspaceBrand}>
        <button type="button" className={s.iconButton} disabled={attempt.submitting} onClick={() => void attempt.leave()} aria-label="Về lịch sử làm bài" title="Về lịch sử làm bài"><AppIcon name="back" /></button>
        <div className={s.brandBlock}>
          <span className={`${foundation.brand} ${s.brand}`}>Ms Chau’s IELTS</span>
          <h1 className={s.headerTitle} title={data.test_version.title}>{data.test_version.title}</h1>
        </div>
        <span className={s.modeBadge}>{modeLabel(data.attempt.mode)}</span>
      </div>
      <div className={s.workspaceTools}>
        <span className={[s.timer, attempt.remaining !== null && attempt.remaining < 300 ? s.timerWarning : ""].join(" ")}>
          <AppIcon name="clock" width="19" height="19" /><span><small>{attempt.remaining === null ? "Thời gian" : "Còn lại"}</small><strong>{clockLabel(attempt.remaining)}</strong></span>
        </span>
        <span className={`${s.saveStatus} ${attempt.saveState === "error" || attempt.saveState === "offline" ? s.saveWarning : ""}`} title={saveLabel} aria-live="polite">
          <AppIcon name={attempt.saveState === "saved" ? "check" : "cloud"} width="17" height="17" /><span>{saveLabel}</span>
        </span>
        <FoundationThemeToggle />
        <button type="button" className={s.primaryButton} disabled={disabled} onClick={() => setSubmitOpen(true)}>{attempt.submitting ? "Đang nộp…" : "Nộp bài"}<AppIcon name="arrow" width="17" height="17" /></button>
      </div>
    </header>
  </>;
}
