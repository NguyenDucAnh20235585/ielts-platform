import { AppIcon } from "@/frontend/components/ui/icons";
import { durationLabel, modeLabel } from "../../format";
import type { ModeOption } from "../../types";
import s from "./mode-card.module.css";

export function ModeCard({ mode, selected, onSelect, disabled, type }: { mode: ModeOption; selected: boolean; onSelect: () => void; disabled: boolean; type: string }) {
  const mock = mode.mode === "MOCK";
  const id = `test-mode-${mode.mode}`;
  return (
    <div className={`${s.modeOption} relative flex min-w-0 only:col-span-full`}>
      <input id={id} className={`${s.modeInput} absolute size-px overflow-hidden p-0 border-0 whitespace-nowrap [clip-path:inset(50%)]`} type="radio" name="test-mode" checked={selected} disabled={disabled} onChange={onSelect}
        aria-labelledby={`${id}-title`} aria-describedby={`${id}-description ${id}-features ${id}-remaining`} />
      <label htmlFor={id} className={`${s.modeCard} flex min-w-0 w-full flex-col p-[20px] border border-solid border-[color:var(--control-border)] rounded-[12px] bg-[var(--surface)] text-[color:var(--text)] cursor-pointer [@media(max-width:600px)]:p-[18px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]`}>
        <span className="flex items-center gap-[12px] [@media(max-width:900px)]:flex-wrap [@media(max-width:380px)]:gap-[10px]">
          <span className={`${s.selectionIndicator} grid size-[22px] shrink-0 place-items-center border border-solid border-[color:var(--control-border)] rounded-full bg-[var(--surface)] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]`}>{selected && <AppIcon name="check" width="14" height="14" />}</span>
          <span className="flex min-w-0 [flex:1] flex-col gap-[5px]"><span id={`${id}-title`} className="text-[color:var(--text)] text-[17px] font-[600] leading-[1.7] [@media(max-width:600px)_and_(width>380px)]:text-[16px] [@media(max-width:380px)]:text-[15px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">Chế độ {modeLabel(mode.mode)}</span><span className="text-[color:var(--text-muted)] text-[10px] leading-[1.8] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">{mock ? "Mock Test Mode" : "Practice Mode"}</span></span>
          <span className="shrink-0 px-[8px] py-[4px] border border-solid border-[color:var(--border)] rounded-[5px] bg-[var(--secondary)] text-[color:var(--on-secondary)] text-[10px] font-[500] leading-[1.7] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">{mock ? "Thi thử" : "Linh hoạt"}</span>
        </span>
        <span id={`${id}-description`} className="block my-[12px] mx-0 text-[color:var(--text-muted)] text-[13px] leading-[1.9] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">{mock ? "Làm quen với áp lực thời gian và hoàn tất bài trong thời lượng được quy định." : "Tập trung rèn kỹ năng đọc hiểu và nghe theo nhịp độ phù hợp với bạn."}</span>
        <span id={`${id}-features`} className={`${s.modeFeatures} flex flex-col gap-[8px] mb-[14px] pt-[12px] border-t border-solid border-[color:var(--border)] [&>span]:flex [&>span]:items-start [&>span]:gap-[9px] [&>span]:text-[color:var(--text-muted)] [&>span]:text-[13px] [&>span]:leading-[1.9] [&>span]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] [&_svg]:shrink-0 [&_svg]:mt-[3px] [&_svg]:text-[color:var(--primary)] [&_svg]:motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]`} role="list">
          <span role="listitem"><AppIcon name={mode.duration_seconds === null ? "infinity" : "clock"} width="17" height="17" /><span>{mode.duration_seconds === null ? "Không giới hạn thời gian" : "Thời lượng: " + durationLabel(mode.duration_seconds)}</span></span>
          <span role="listitem"><AppIcon name="cloud" width="17" height="17" /><span>Tự lưu đáp án trong quá trình làm bài</span></span>
          <span role="listitem"><AppIcon name="book" width="17" height="17" /><span>{mode.answer_visibility === "NEVER" ? "Chỉ xem kết quả tổng quan sau khi nộp" : "Xem đáp án và lời giải sau khi nộp"}</span></span>
          {type === "LISTENING" && <span role="listitem"><AppIcon name="headphones" width="17" height="17" /><span>{mode.allow_replay ? "Cho phép nghe lại theo giới hạn của đề" : "Không nghe lại audio"}</span></span>}
        </span>
        <span id={`${id}-remaining`} className="flex items-center justify-between flex-wrap gap-y-[8px] gap-x-[12px] mt-auto pt-[12px] border-t border-solid border-[color:var(--border)] text-[color:var(--text-muted)] text-[11px] leading-[1.8] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]">
          <span>Số lượt còn lại</span><strong className={["text-[12px] font-[500] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]", mode.attempts_remaining === 0 ? "text-[color:var(--danger)]" : "text-[color:var(--primary)]"].join(" ")}>{mode.attempts_remaining === null ? "Không giới hạn" : mode.attempts_remaining === 0 ? "Đã hết lượt" : "Còn " + mode.attempts_remaining + " lượt"}</strong>
        </span>
      </label>
    </div>
  );
}
