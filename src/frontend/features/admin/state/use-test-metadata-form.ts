"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { adminApi, adminError, body, testApiUrl, useAdminVersion } from "../client-api";
import { versionUrl, type AdminTest, type TestDetail, type VersionBrief } from "../client-types";
import { useAdmin, useDraftGuard } from "./admin-context";

export type TestMetadataOptions = { onClose: () => void } & (
  | { mode: "create"; initialType: AdminTest["type"] }
  | { mode: "edit"; detail: TestDetail; onSaved: () => Promise<unknown> }
);

export function useTestMetadataForm(options: TestMetadataOptions) {
  const router = useRouter();
  const { confirmLeave, setDirty } = useAdmin();
  const creating = options.mode === "create";
  const test = creating ? null : options.detail.test;
  const initialType = creating ? options.initialType : options.detail.test.type;
  const [fields, setFields] = useState({
    title: test?.title ?? "",
    type: initialType,
    description: test?.description ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const neverPublished = creating || options.detail.versions.every((version) => version.status === "DRAFT");
  const draft = useAdminVersion(neverPublished ? test?.draft_version?.id : null);
  const canChangeType = creating || (!draft.loading && !draft.error && draft.data?.sections.length === 0);
  const dirty = fields.title !== (test?.title ?? "")
    || fields.description !== (test?.description ?? "")
    || fields.type !== initialType;
  const canSubmit = !busy && (creating || dirty);
  useDraftGuard(dirty);

  function change(patch: Partial<typeof fields>) {
    setFields((current) => ({ ...current, ...patch }));
    setError(null);
  }

  function cancel() {
    confirmLeave(options.onClose);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    const title = fields.title.trim();
    if (!title) {
      setError(creating ? "Vui lòng nhập tên đề." : "Tên đề không được để trống.");
      return;
    }

    const metadata = { title, description: fields.description.trim() || null };
    setBusy(true);
    setError(null);
    try {
      if (creating) {
        const { test_version } = await adminApi<{ test_version: VersionBrief }>("/api/admin/tests", {
          method: "POST",
          ...body({ ...metadata, type: fields.type }),
        });
        setDirty(false);
        router.push(versionUrl(test_version.id));
      } else {
        await adminApi(testApiUrl(options.detail.test.id), {
          method: "PATCH",
          ...body({
            ...metadata,
            ...(canChangeType && fields.type !== initialType ? { type: fields.type } : {}),
          }),
        });
        setDirty(false);
        await options.onSaved();
        options.onClose();
      }
    } catch (err) {
      setError(adminError(err));
      setBusy(false);
    }
  }

  return { fields, change, creating, busy, error, cancel, submit, canSubmit, draft, neverPublished, canChangeType };
}
