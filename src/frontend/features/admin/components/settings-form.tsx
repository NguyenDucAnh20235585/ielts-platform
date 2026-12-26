"use client";

import { useState, type FormEvent } from "react";
import type { ModeSettings, ModeSettingsMap, VersionEditor } from "../client-types";
import { useEditorForm, type SaveNode } from "../state/use-editor-form";
import { control, themeTransition } from "./admin-styles";
import { EditorError } from "./content-forms";
import { checkbox, field, fields, muted, ruleBox } from "./workspace-ui";

function validateSettings(settings: ModeSettingsMap) {
  if (!settings.practice.enabled && !settings.mock.enabled) throw new Error("Phải bật ít nhất một chế độ.");
  for (const mode of ["practice", "mock"] as const) {
    const value = settings[mode];
    if (
      (mode === "mock" && value.duration_seconds === null) ||
      (value.duration_seconds !== null && (value.duration_seconds < 60 || value.duration_seconds > 14400))
    ) {
      throw new Error("Thi thử cần giới hạn thời gian. Thời lượng hợp lệ từ 1 đến 240 phút.");
    }
    if (mode === "mock" && value.answer_visibility === "IMMEDIATELY_IN_PRACTICE") {
      throw new Error("Thi thử không cho phép xem đáp án ngay khi làm bài.");
    }
    if (
      (value.max_attempts !== null && (!Number.isInteger(value.max_attempts) || value.max_attempts < 1)) ||
      (value.max_plays !== null && (!Number.isInteger(value.max_plays) || value.max_plays < 1))
    ) {
      throw new Error("Số lượt làm và số lần phát phải là số nguyên từ 1 trở lên.");
    }
  }
}

export function SettingsForm({ version, readOnly, onSave, totalMarks }: {
  version: VersionEditor;
  readOnly: boolean;
  onSave: SaveNode;
  totalMarks: number;
}) {
  const [settings, setSettings] = useState<ModeSettingsMap>(version.settings);
  const form = useEditorForm(settings);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnly || !form.dirty) return;
    void form.save(async () => {
      validateSettings(settings);
      await onSave(settings);
    });
  }

  return (
    <form
      id="admin-editor-form"
      className="mx-auto grid max-w-[1040px] grid-cols-1 gap-6 [&_[data-admin-alert]]:my-0"
      onSubmit={submit}
      aria-busy={form.busy}
    >
      <h2 className="sr-only">Cấu hình chế độ làm bài</h2>
      {form.error && <EditorError message={form.error} />}
      <fieldset disabled={readOnly || form.busy} className="grid min-w-0 grid-cols-1 items-start gap-8 md:grid-cols-2 md:gap-12">
        {(["practice", "mock"] as const).map((mode) => (
          <ModeFields
            key={mode}
            mode={mode}
            value={settings[mode]}
            listening={version.test.type === "LISTENING"}
            onChange={(value) => setSettings((current) => ({ ...current, [mode]: value }))}
          />
        ))}
      </fieldset>
      <details className="border-t border-solid border-[color:var(--border)] pt-3">
        <summary className="min-h-10 cursor-pointer py-2 font-semibold">
          Bảng quy đổi band · {totalMarks} điểm tối đa
        </summary>
        <p className={muted}>
          {version.band_conversion.source === "CUSTOM" ? "Bảng tùy chỉnh" : "Bảng mặc định"}
          {totalMarks !== 40 && " · Đề khác 40 điểm chỉ tính điểm thô."}
        </p>
        <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(104px,1fr))] gap-x-4 gap-y-2">
          {version.band_conversion.ranges.map((range) => (
            <div key={range.min_raw} className="flex items-baseline justify-between border-b border-solid border-[color:var(--border)] py-2 tabular-nums">
              <dt className={muted}>{range.min_raw === range.max_raw ? range.min_raw : `${range.min_raw}–${range.max_raw}`} điểm</dt>
              <dd className="font-semibold text-[color:var(--primary)]">{range.band.toFixed(1)}</dd>
            </div>
          ))}
        </dl>
      </details>
    </form>
  );
}

function ModeFields({
  mode,
  value,
  onChange,
  listening,
}: {
  mode: "practice" | "mock";
  value: ModeSettings;
  onChange: (value: ModeSettings) => void;
  listening: boolean;
}) {
  const patch = (changes: Partial<ModeSettings>) => onChange({ ...value, ...changes });
  const mock = mode === "mock";
  return (
    <section className="min-w-0">
      <header className="mb-4 flex items-center justify-between gap-3 border-b border-solid border-[color:var(--border)] pb-3">
        <h3 className="text-lg font-semibold">{mock ? "Thi thử" : "Luyện tập"}</h3>
        <label className="relative inline-flex min-h-[40px] cursor-pointer items-center has-[:disabled]:cursor-not-allowed">
          <input
            type="checkbox"
            role="switch"
            className="peer sr-only"
            checked={value.enabled}
            onChange={(event) => patch({ enabled: event.target.checked })}
            aria-label={mock ? "Bật chế độ Thi thử" : "Bật chế độ Luyện tập"}
          />
          <span
            aria-hidden="true"
            className={[
              "h-[24px] w-[42px] rounded-full bg-[var(--control-border)] p-[3px] peer-checked:bg-[var(--primary)] peer-disabled:opacity-60",
              "before:block before:size-[18px] before:rounded-full before:bg-[var(--surface)] before:content-[''] peer-checked:before:translate-x-[18px] peer-checked:before:bg-[var(--on-primary)]",
              "peer-focus-visible:[outline:3px_solid_var(--brand-accent)] peer-focus-visible:outline-offset-[5px] motion-safe:before:transition-transform",
              themeTransition,
            ].join(" ")}
          />
        </label>
      </header>
      <div className={fields}>
        <div className="grid gap-3">
          {!mock && (
            <label className={checkbox}>
              <input
                type="checkbox"
                checked={value.duration_seconds === null}
                onChange={(event) => patch({ duration_seconds: event.target.checked ? null : 3600 })}
              />
              Không giới hạn thời gian
            </label>
          )}
          <label className={field}>
            <span>{mock ? "Thời gian bắt buộc" : "Thời gian giới hạn"} (phút)</span>
            <input
              className={control}
              type="number"
              min={1}
              max={240}
              step="any"
              required={mock}
              disabled={!mock && value.duration_seconds === null}
              value={value.duration_seconds === null ? "" : Number((value.duration_seconds / 60).toFixed(3))}
              onChange={(event) =>
                patch({ duration_seconds: event.target.value ? Math.round(Number(event.target.value) * 60) : null })
              }
            />
            <small>Cho phép từ 1 đến 240 phút.</small>
          </label>
        </div>
        <div className={ruleBox}>
          <label className={checkbox}>
            <input
              type="checkbox"
              checked={value.max_attempts === null}
              onChange={(event) => patch({ max_attempts: event.target.checked ? null : 1 })}
            />
            Không giới hạn lượt làm
          </label>
          <label className={field}>
            <span>Số lượt / học viên</span>
            <input
              className={control}
              type="number"
              min={1}
              step={1}
              disabled={value.max_attempts === null}
              required={value.max_attempts !== null}
              value={value.max_attempts ?? ""}
              onChange={(event) => patch({ max_attempts: Number(event.target.value) })}
            />
          </label>
        </div>
        <label className={field}>
          <span>Chính sách xem đáp án</span>
          <select
            className={control}
            value={value.answer_visibility}
            onChange={(event) => patch({ answer_visibility: event.target.value as ModeSettings["answer_visibility"] })}
          >
            <option value="NEVER">Không hiển thị</option>
            <option value="AFTER_SUBMIT">Sau khi nộp bài</option>
            {!mock && <option value="IMMEDIATELY_IN_PRACTICE">Ngay khi luyện tập</option>}
          </select>
        </label>
        {listening && (
          <div className={ruleBox}>
            <h4>Âm thanh</h4>
            {[
              ["allow_pause", "Cho phép tạm dừng"],
              ["allow_replay", "Cho phép phát lại"],
              ["allow_seek", "Cho phép tua"],
            ].map(([key, label]) => (
              <label className={checkbox} key={key}>
                <input
                  type="checkbox"
                  checked={value[key as "allow_pause" | "allow_replay" | "allow_seek"]}
                  onChange={(event) => patch({ [key]: event.target.checked })}
                />
                {label}
              </label>
            ))}
            <label className={checkbox}>
              <input
                type="checkbox"
                checked={value.max_plays === null}
                onChange={(event) => patch({ max_plays: event.target.checked ? null : 1 })}
              />
              Không giới hạn số lần phát
            </label>
            <label className={field}>
              <span>Số lần phát tối đa</span>
              <input
                className={control}
                type="number"
                min={1}
                step={1}
                disabled={value.max_plays === null}
                required={value.max_plays !== null}
                value={value.max_plays ?? ""}
                onChange={(event) => patch({ max_plays: Number(event.target.value) })}
              />
            </label>
          </div>
        )}
      </div>
    </section>
  );
}
