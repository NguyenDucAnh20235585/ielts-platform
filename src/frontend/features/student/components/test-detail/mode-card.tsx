import { AppIcon } from "@/frontend/components/ui/icons";
import { durationLabel, modeLabel } from "../../format";
import type { ModeOption } from "../../types";
import s from "./mode-card.module.css";

export function ModeCard({
  mode,
  selected,
  onSelect,
  disabled,
  type,
}: {
  mode: ModeOption;
  selected: boolean;
  onSelect: () => void;
  disabled: boolean;
  type: string;
}) {
  const id = `test-mode-${mode.mode}`;

  return (
    <div className="relative flex min-w-0">
      <input
        id={id}
        className={`${s.modeInput} sr-only`}
        type="radio"
        name="test-mode"
        checked={selected}
        disabled={disabled}
        onChange={onSelect}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-features ${id}-remaining`}
      />

      <label
        htmlFor={id}
        className={`${s.modeCard} flex w-full min-w-0 cursor-pointer items-start gap-3 rounded-lg border border-solid border-[color:var(--border)] bg-transparent p-4 motion-safe:transition-colors motion-safe:duration-[180ms] sm:gap-4 sm:p-5`}
      >
        <span
          aria-hidden="true"
          className={`${s.selectionIndicator} mt-0.5 grid size-[22px] shrink-0 place-items-center rounded-full border border-solid border-[color:var(--control-border)] bg-[var(--surface)]`}
        >
          {selected && (
            <AppIcon name="check" width="14" height="14" />
          )}
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <span
            id={`${id}-title`}
            className="text-[17px] font-semibold leading-[1.5] text-[color:var(--text)]"
          >
            {modeLabel(mode.mode)}
          </span>

          <span
            id={`${id}-features`}
            className="flex min-w-0 flex-col gap-1 text-[13px] leading-[1.7] text-[color:var(--text-muted)]"
          >
            <span>
              {mode.duration_seconds === null
                ? "Không giới hạn thời gian"
                : "Thời lượng: " + durationLabel(mode.duration_seconds)}
            </span>

            <span>
              {mode.answer_visibility === "NEVER"
                ? "Chỉ xem kết quả tổng quan sau khi nộp"
                : "Xem đáp án và lời giải sau khi nộp"}
            </span>

            {type === "LISTENING" && (
              <span>
                {mode.allow_replay
                  ? "Cho phép nghe lại theo giới hạn của đề"
                  : "Không nghe lại audio"}
              </span>
            )}
          </span>

          <span
            id={`${id}-remaining`}
            className={[
              "text-[12px] font-medium leading-[1.6]",
              mode.attempts_remaining === 0
                ? "text-[color:var(--danger)]"
                : "text-[color:var(--text-muted)]",
            ].join(" ")}
          >
            {mode.attempts_remaining === null
              ? "Không giới hạn lượt làm"
              : mode.attempts_remaining === 0
                ? "Đã hết lượt làm"
                : "Còn " + mode.attempts_remaining + " lượt làm"}
          </span>
        </span>
      </label>
    </div>
  );
}
