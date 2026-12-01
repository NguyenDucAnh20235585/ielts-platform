import { AppIcon } from "@/frontend/components/ui/icons";
import { durationLabel, modeLabel } from "../../format";
import type { ModeOption } from "../../types";
import s from "../../pages/test-detail.module.css";

export function ModeCard({ mode, selected, onSelect, disabled, type }: { mode: ModeOption; selected: boolean; onSelect: () => void; disabled: boolean; type: string }) {
  const mock = mode.mode === "MOCK";
  const id = `test-mode-${mode.mode}`;
  return (
    <div className={s.modeOption}>
      <input id={id} className={s.modeInput} type="radio" name="test-mode" checked={selected} disabled={disabled} onChange={onSelect}
        aria-labelledby={`${id}-title`} aria-describedby={`${id}-description ${id}-features ${id}-remaining`} />
      <label htmlFor={id} className={s.modeCard}>
        <span className={s.modeHeading}>
          <span className={s.selectionIndicator}>{selected && <AppIcon name="check" width="14" height="14" />}</span>
          <span className={s.modeHeadingText}><span id={`${id}-title`} className={s.modeTitle}>Chế độ {modeLabel(mode.mode)}</span><span className={s.modeSubtitle}>{mock ? "Mock Test Mode" : "Practice Mode"}</span></span>
          <span className={s.modeBadge}>{mock ? "Thi thử" : "Linh hoạt"}</span>
        </span>
        <span id={`${id}-description`} className={s.modeDescription}>{mock ? "Làm quen với áp lực thời gian và hoàn tất bài trong thời lượng được quy định." : "Tập trung rèn kỹ năng đọc hiểu và nghe theo nhịp độ phù hợp với bạn."}</span>
        <span id={`${id}-features`} className={s.modeFeatures} role="list">
          <span role="listitem"><AppIcon name={mode.duration_seconds === null ? "infinity" : "clock"} width="17" height="17" /><span>{mode.duration_seconds === null ? "Không giới hạn thời gian" : "Thời lượng: " + durationLabel(mode.duration_seconds)}</span></span>
          <span role="listitem"><AppIcon name="cloud" width="17" height="17" /><span>Tự lưu đáp án trong quá trình làm bài</span></span>
          <span role="listitem"><AppIcon name="book" width="17" height="17" /><span>{mode.answer_visibility === "NEVER" ? "Chỉ xem kết quả tổng quan sau khi nộp" : "Xem đáp án và lời giải sau khi nộp"}</span></span>
          {type === "LISTENING" && <span role="listitem"><AppIcon name="headphones" width="17" height="17" /><span>{mode.allow_replay ? "Cho phép nghe lại theo giới hạn của đề" : "Không nghe lại audio"}</span></span>}
        </span>
        <span id={`${id}-remaining`} className={s.modeRemaining}>
          <span>Số lượt còn lại</span><strong className={mode.attempts_remaining === 0 ? s.exhausted : undefined}>{mode.attempts_remaining === null ? "Không giới hạn" : mode.attempts_remaining === 0 ? "Đã hết lượt" : "Còn " + mode.attempts_remaining + " lượt"}</strong>
        </span>
      </label>
    </div>
  );
}
