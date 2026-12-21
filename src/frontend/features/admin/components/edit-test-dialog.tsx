"use client";

import { useState, type FormEvent } from "react";
import { skillLabel } from "@/frontend/features/student/format";
import { TEST_TYPES } from "@/shared/test/api-enums";
import { adminApi, adminError, body, useAdminResource } from "../client-api";
import type { TestDetail, VersionEditor } from "../client-types";
import { useAdmin, useDraftGuard } from "../state/admin-context";
import { control, modalFooter, primaryButton, secondaryButton } from "./admin-styles";
import { Alert, Modal } from "./admin-ui";

type EditTestDialogProps = {
  detail: TestDetail;
  onClose: () => void;
  onSaved: () => Promise<unknown>;
};

function useTestMetadataForm({ detail, onClose, onSaved }: EditTestDialogProps) {
  const { test, versions } = detail;
  const { confirmLeave, setDirty } = useAdmin();
  const [fields, setFields] = useState({
    title: test.title,
    description: test.description ?? "",
    type: test.type,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const neverPublished = versions.every((version) => version.status === "DRAFT");
  const draftId = neverPublished ? test.draft_version?.id : null;
  const draft = useAdminResource<VersionEditor>(
    draftId ? "/api/admin/test-versions/" + encodeURIComponent(draftId) : null,
  );
  const canChangeType = !draft.loading && !draft.error && draft.data?.sections.length === 0;
  const dirty = fields.title !== test.title
    || fields.description !== (test.description ?? "")
    || fields.type !== test.type;
  useDraftGuard(dirty);

  function change(values: Partial<typeof fields>) {
    setFields((current) => ({ ...current, ...values }));
    setError(null);
  }

  function cancel() {
    confirmLeave(onClose);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !dirty) return;
    if (!fields.title.trim()) {
      setError("Tên đề không được để trống.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await adminApi("/api/admin/tests/" + encodeURIComponent(test.id), {
        method: "PATCH",
        ...body({
          title: fields.title.trim(),
          description: fields.description.trim() || null,
          ...(canChangeType && fields.type !== test.type ? { type: fields.type } : {}),
        }),
      });
      setDirty(false);
      await onSaved();
      onClose();
    } catch (err) {
      setError(adminError(err));
      setBusy(false);
    }
  }

  return { fields, change, dirty, busy, error, cancel, submit, draft, neverPublished, canChangeType };
}

export function EditTestDialog(props: EditTestDialogProps) {
  const form = useTestMetadataForm(props);
  const { fields, change, draft, busy } = form;

  return (
    <Modal title="Sửa thông tin đề" busy={busy} onClose={form.cancel}>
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
              className={`${control} max-sm:text-[16px]!`}
              value={fields.title}
              onChange={(event) => change({ title: event.target.value })}
            />
          </label>

          <fieldset>
            <legend className="font-medium">Kỹ năng</legend>
            {form.canChangeType ? (
              <div className="flex flex-wrap gap-x-6">
                {Object.values(TEST_TYPES).map((type) => (
                  <label key={type} className="inline-flex min-h-11 cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="test-skill"
                      value={type}
                      checked={fields.type === type}
                      onChange={() => change({ type })}
                      className="size-4 cursor-pointer accent-[var(--primary)]"
                    />
                    {skillLabel(type)}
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
              rows={4}
              maxLength={5000}
              className={`${control} max-sm:text-[16px]!`}
              value={fields.description}
              onChange={(event) => change({ description: event.target.value })}
            />
          </label>
        </fieldset>

        <footer className={modalFooter}>
          <button className={secondaryButton} type="button" disabled={busy} onClick={form.cancel}>Hủy</button>
          <button className={primaryButton} type="submit" disabled={busy || !form.dirty}>
            {busy ? "Đang lưu…" : "Lưu thay đổi"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
