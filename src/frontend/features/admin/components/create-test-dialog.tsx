"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { adminApi, adminError, body } from "../client-api";
import { versionUrl, type AdminTest, type VersionBrief } from "../client-types";
import { useAdmin, useDraftGuard } from "../state/admin-context";
import { catalogueSkills } from "../state/use-admin-catalogue";
import { AdminIcon } from "./admin-icons";
import { control, modalFooter, primaryButton, secondaryButton } from "./admin-styles";
import { Alert, Modal } from "./admin-ui";

export function CreateTestDialog({ initialType, onClose }: {
  initialType: AdminTest["type"];
  onClose: () => void;
}) {
  const router = useRouter();
  const { confirmLeave, setDirty } = useAdmin();
  const [type, setType] = useState(initialType);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useDraftGuard(Boolean(title || description || type !== initialType));

  function cancel() {
    confirmLeave(onClose);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!title.trim()) {
      setError("Vui lòng nhập tên đề.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const data = await adminApi<{ test_version: VersionBrief }>("/api/admin/tests", {
        method: "POST",
        ...body({ title: title.trim(), type, description: description.trim() || null }),
      });
      setDirty(false);
      router.push(versionUrl(data.test_version.id));
    } catch (err) {
      setError(adminError(err));
      setBusy(false);
    }
  }

  return (
    <Modal title="Tạo đề mới" busy={busy} onClose={cancel}>
      <form onSubmit={submit}>
        <fieldset disabled={busy} className="grid gap-5 px-[18px] pt-3 pb-6 sm:px-6 [&_[data-admin-alert]]:my-0">
          {error && <Alert danger>{error}</Alert>}
          <label className="grid gap-2">
            <span className="flex items-center justify-between gap-2 font-medium">
              Tên đề thi
              <span aria-hidden="true" className="text-xs font-normal text-[color:var(--text-muted)] tabular-nums">
                {title.length}/200
              </span>
            </span>
            <input
              autoFocus
              required
              maxLength={200}
              className={`${control} max-sm:text-[16px]!`}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ví dụ: Cambridge IELTS 19 – Test 1"
            />
          </label>

          <fieldset>
            <legend className="font-medium">Kỹ năng</legend>
            <div className="flex flex-wrap gap-x-6">
              {catalogueSkills.map((skill) => (
                <label key={skill.value} className="inline-flex min-h-11 cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="new-test-skill"
                    value={skill.value}
                    checked={type === skill.value}
                    onChange={() => setType(skill.value)}
                    className="size-4 cursor-pointer accent-[var(--primary)]"
                  />
                  {skill.label}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="grid gap-2">
            <span className="font-medium">
              Mô tả <span className="text-xs font-normal text-[color:var(--text-muted)]">(tùy chọn)</span>
            </span>
            <textarea
              rows={3}
              maxLength={5000}
              className={`${control} max-sm:text-[16px]!`}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
        </fieldset>
        <footer className={modalFooter}>
          <button className={secondaryButton} type="button" disabled={busy} onClick={cancel}>Hủy</button>
          <button className={primaryButton} type="submit" disabled={busy}>
            {busy ? "Đang tạo…" : "Tạo và soạn đề"}
            <AdminIcon name="arrow" width="16" height="16" />
          </button>
        </footer>
      </form>
    </Modal>
  );
}
