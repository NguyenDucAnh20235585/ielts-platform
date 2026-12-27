"use client";

import { skillLabel } from "@/frontend/features/student/format";
import { testSkills } from "../client-types";
import { useTestMetadataForm, type TestMetadataOptions } from "../state/use-test-metadata-form";
import { AdminIcon } from "./admin-icons";
import { control, modalFooter, primaryButton, secondaryButton } from "./admin-styles";
import { Alert, Modal } from "./admin-ui";

const inputClass = `${control} max-sm:text-[16px]!`;

export function TestMetadataDialog(props: TestMetadataOptions) {
  const form = useTestMetadataForm(props);
  const { fields, change, creating, busy, draft } = form;

  return (
    <Modal title={creating ? "Tạo đề mới" : "Sửa thông tin đề"} busy={busy} onClose={form.cancel}>
      <form onSubmit={form.submit} aria-busy={busy}>
        <fieldset disabled={busy} className="grid gap-5 px-[18px] pt-3 pb-6 sm:px-6 [&_[data-admin-alert]]:my-0">
          {form.error && <Alert danger>{form.error}</Alert>}
          <label className="grid min-w-0 gap-2">
            <span className="flex items-center justify-between gap-2 font-medium">
              Tên đề thi
              <span aria-hidden="true" className="text-xs font-normal text-[color:var(--text-muted)] tabular-nums">
                {fields.title.length}/200
              </span>
            </span>
            <input
              autoFocus
              required
              maxLength={200}
              className={inputClass}
              value={fields.title}
              onChange={(event) => change({ title: event.target.value })}
              placeholder={creating ? "Ví dụ: Cambridge IELTS 19 – Test 1" : undefined}
            />
          </label>

          <fieldset>
            <legend className="font-medium">Kỹ năng</legend>
            {form.canChangeType ? (
              <div className="flex flex-wrap gap-x-6">
                {testSkills.map(({ value, label }) => (
                  <label key={value} className="inline-flex min-h-11 cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="test-skill"
                      value={value}
                      checked={fields.type === value}
                      onChange={() => change({ type: value })}
                      className="size-4 cursor-pointer accent-[var(--primary)]"
                    />
                    {label}
                  </label>
                ))}
              </div>
            ) : (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                <span>{skillLabel(fields.type)}</span>
                {draft.error ? (
                  <Alert danger>
                    Chưa kiểm tra được điều kiện đổi kỹ năng.{" "}
                    <button type="button" className="font-medium! underline underline-offset-4" onClick={() => void draft.refresh()}>
                      Thử lại
                    </button>
                  </Alert>
                ) : (
                  <span role="status" className="text-xs leading-relaxed text-[color:var(--text-muted)]">
                    {draft.loading
                      ? "Đang kiểm tra…"
                      : !form.neverPublished
                        ? "Không thể đổi kỹ năng sau khi xuất bản."
                        : "Chỉ đổi được kỹ năng khi bản nháp chưa có nội dung."}
                  </span>
                )}
              </div>
            )}
          </fieldset>

          <label className="grid min-w-0 gap-2">
            <span className="font-medium">
              Mô tả <span className="text-xs font-normal text-[color:var(--text-muted)]">(tùy chọn)</span>
            </span>
            <textarea
              rows={creating ? 3 : 4}
              maxLength={5000}
              className={inputClass}
              value={fields.description}
              onChange={(event) => change({ description: event.target.value })}
            />
          </label>
        </fieldset>

        <footer className={modalFooter}>
          <button className={secondaryButton} type="button" disabled={busy} onClick={form.cancel}>Hủy</button>
          <button className={primaryButton} type="submit" disabled={!form.canSubmit}>
            {creating ? (
              <>
                {busy ? "Đang tạo…" : "Tạo và soạn đề"}
                <AdminIcon name="arrow" width="16" height="16" />
              </>
            ) : busy ? "Đang lưu…" : "Lưu thay đổi"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
