"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { SkillBadge } from "@/frontend/features/student/components/ui";
import { adminApi, adminError, body, useAdminResource } from "../client-api";
import { dateLabel, versionUrl, type AdminTest, type TestDetail, type VersionEditor } from "../client-types";
import { AdminIcon } from "../components/admin-icons";
import { AdminShell } from "../components/admin-shell";
import {
  control,
  headingIcon,
  pageHeading,
  panel,
  primaryButton,
  secondaryButton,
  smallPrimary,
  smallSecondary,
  themeTransition,
} from "../components/admin-styles";
import { Alert, Empty, ModeBadges, StatusBadge } from "../components/admin-ui";
import { TestActions } from "../components/test-actions";
import { useAdmin, useDraftGuard } from "../state/admin-context";

const card = `${panel} @container grid grid-cols-1 gap-[22px] p-[24px] [&_[data-admin-alert]]:my-0 [@media(max-width:600px)]:gap-[18px] [@media(max-width:600px)]:p-[18px]`;
const textLink = "inline-flex min-h-[36px] w-fit items-center gap-[6px] rounded-[4px] font-[600] text-[color:var(--primary)]! hover:underline! hover:underline-offset-4";

export function AdminTestDetailPage({ testId }: { testId: string }) {
  const resource = useAdminResource<TestDetail>("/api/admin/tests/" + encodeURIComponent(testId));
  const detail = resource.data;
  const candidate = detail && detail.versions.every((version) => version.status === "DRAFT") ? detail.test.draft_version : null;
  const draft = useAdminResource<VersionEditor>(candidate ? "/api/admin/test-versions/" + candidate.id : null);
  const canChangeType = Boolean(candidate && draft.data && draft.data.sections.length === 0 && !draft.loading && !draft.error);

  return (
    <AdminShell title="Chi tiết đề">
      <div className="mx-auto grid w-full max-w-[max(80%,960px)] min-w-0 grid-cols-1 gap-5">
        <Link className={`${textLink} text-[15px]`} href="/admin/tests">
          <AdminIcon name="back" />Danh sách đề
        </Link>

        {resource.loading ? (
          <Empty loading title="Đang tải thông tin đề…" />
        ) : resource.error ? (
          <Empty title="Chưa thể tải đề" description={resource.error} onRetry={() => void resource.refresh()} />
        ) : detail && (
          <article className={card}>
            <TestHeader detail={detail} onRefresh={resource.refresh} />
            {draft.error && (
              <Alert danger>
                Chưa kiểm tra được điều kiện đổi kỹ năng.{" "}
                <button className="rounded-[4px] font-[600]! underline underline-offset-4" type="button" onClick={() => void draft.refresh()}>
                  Thử lại
                </button>
              </Alert>
            )}
            <MetadataForm
              key={detail.test.updated_at}
              test={detail.test}
              canChangeType={canChangeType}
              onSaved={resource.refresh}
            >
              <VersionList detail={detail} />
            </MetadataForm>
          </article>
        )}
      </div>
    </AdminShell>
  );
}

function TestHeader({ detail, onRefresh }: { detail: TestDetail; onRefresh: () => Promise<unknown> }) {
  const { test, versions } = detail;
  const preview = test.current_version ?? test.draft_version ?? versions[0];

  return (
    <header aria-labelledby="test-title" className="border-b border-solid border-[color:var(--border)] pb-5">
      <div className="flex flex-col gap-[22px] @min-[800px]:flex-row @min-[800px]:items-start @min-[800px]:justify-between">
        <div className="grid min-w-0 gap-[10px] [overflow-wrap:anywhere]">
          <div className="flex flex-wrap items-center gap-[6px]">
            <SkillBadge type={test.type} />
            <StatusBadge status={test.status} />
          </div>
          <h1 id="test-title" className={pageHeading}>
            {test.title}
          </h1>
          <small className="text-[14px] text-[color:var(--text-muted)]">Cập nhật {dateLabel(test.updated_at)}</small>
        </div>
        <div className="grid shrink-0 auto-cols-fr grid-flow-col gap-2 @min-[800px]:auto-cols-[136px] [&>div]:contents [&_button]:px-2 [&>a]:px-2 @max-[410px]:[&_svg]:hidden @max-[340px]:grid-flow-row">
          {preview && (
            <Link className={secondaryButton} href={versionUrl(preview.id) + "/preview"}>
              <AdminIcon name="eye" />Xem trước
            </Link>
          )}
          <TestActions test={test} onComplete={onRefresh} />
        </div>
      </div>
    </header>
  );
}

function SectionHeading({ icon, title }: {
  icon: "settings" | "history";
  title: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-[12px]">
      <span className={headingIcon}>
        <AdminIcon name={icon} width="20" height="20" />
      </span>
      <div className="min-w-0 flex-[1_1_180px]">
        <h2 className="text-[22px] font-semibold leading-[1.5] max-sm:text-[20px]">{title}</h2>
      </div>
    </div>
  );
}

function MetadataForm({ test, canChangeType, onSaved, children }: {
  children: ReactNode;
  test: AdminTest;
  canChangeType: boolean;
  onSaved: () => Promise<unknown>;
}) {
  const { setDirty, confirmLeave } = useAdmin();
  const [title, setTitle] = useState(test.title);
  const [description, setDescription] = useState(test.description ?? "");
  const [type, setType] = useState(test.type);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const dirty = !saved && (title !== test.title || description !== (test.description ?? "") || type !== test.type);
  useDraftGuard(dirty);

  function cancelChanges() {
    confirmLeave(() => {
      setTitle(test.title);
      setDescription(test.description ?? "");
      setType(test.type);
      setError(null);
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !dirty) return;
    if (!title.trim()) {
      setError("Tên đề không được để trống.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await adminApi("/api/admin/tests/" + test.id, {
        method: "PATCH",
        ...body({
          title: title.trim(),
          description: description.trim() || null,
          ...(canChangeType && type !== test.type ? { type } : {}),
        }),
      });
      setSaved(true);
      setDirty(false);
      await onSaved();
    } catch (err) {
      setError(adminError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="grid min-w-0 grid-cols-1 gap-5" onSubmit={submit} aria-busy={busy}>
      <SectionHeading icon="settings" title="Thông tin chung" />
      {error && <Alert danger>{error}</Alert>}
      <fieldset disabled={busy} className="grid min-w-0 gap-5 text-[15px] [&_input]:text-[15px]! [&_select]:text-[15px]! [&_textarea]:text-[15px]!">
        <div className="grid items-start gap-[18px] @min-[640px]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <label className="grid min-w-0 gap-[8px]">
            <span className="flex items-center gap-[5px] font-[500]">
              Tên đề thi <b className="text-[color:var(--danger)]">*</b>
              <small className="ml-auto text-[13px] font-[400] text-[color:var(--text-muted)]">{title.length}/200</small>
            </span>
            <input
              className={control}
              required
              maxLength={200}
              value={title}
              onChange={(event) => {
                setSaved(false);
                setTitle(event.target.value);
              }}
            />
          </label>
          <label className="grid min-w-0 gap-[8px]">
            <span className="font-[500]">Kỹ năng</span>
            <select
              className={control}
              disabled={!canChangeType}
              value={type}
              onChange={(event) => {
                setSaved(false);
                setType(event.target.value as typeof type);
              }}
            >
              <option value="READING">Reading</option>
              <option value="LISTENING">Listening</option>
            </select>
          </label>
        </div>
        <label className="grid min-w-0 gap-[8px]">
          <span className="font-[500]">Mô tả đề thi</span>
          <textarea
            className={control}
            rows={4}
            maxLength={5000}
            value={description}
            onChange={(event) => {
              setSaved(false);
              setDescription(event.target.value);
            }}
          />
        </label>
      </fieldset>

      {children}

      <div className="flex flex-wrap items-center justify-end gap-[12px] border-t border-solid border-[color:var(--border)] pt-5 @max-[520px]:[&>button]:w-full">
        <span role="status" className="mr-auto text-[14px] text-[color:var(--text-muted)] @max-[520px]:w-full">
          {dirty ? "Có thay đổi chưa lưu" : "Thông tin đã lưu"}
        </span>
        <button className={secondaryButton} type="button" disabled={busy || !dirty} onClick={cancelChanges}>
          Hủy thay đổi
        </button>
        <button className={primaryButton} type="submit" disabled={busy || !dirty}>
          <AdminIcon name="save" />{busy ? "Đang lưu…" : "Lưu thông tin"}
        </button>
      </div>
    </form>
  );
}

function VersionList({ detail }: { detail: TestDetail }) {
  const { test, versions } = detail;
  return (
    <section className="grid min-w-0 grid-cols-1 gap-5 border-t border-solid border-[color:var(--border)] pt-5">
      <SectionHeading icon="history" title="Danh sách phiên bản" />

      {versions.length === 0 ? (
        <Empty title="Chưa có phiên bản" />
      ) : (
        <div
          role="region"
          aria-label="Danh sách phiên bản"
          tabIndex={0}
          className="min-w-0 overflow-x-auto rounded-[12px] border border-solid border-[color:var(--border)] [scrollbar-width:thin]"
        >
          <table className="w-full min-w-[900px] border-collapse text-left text-[15px]">
            <caption className="sr-only">Danh sách phiên bản của {test.title}</caption>
            <thead className={`bg-[var(--surface-hover)] text-[13px] tracking-[0.3px] text-[color:var(--text-muted)] uppercase ${themeTransition}`}>
              <tr>
                {["Phiên bản", "Trạng thái", "Chế độ", "Lượt làm", "Ngày tạo / Xuất bản", "Thao tác"].map((label) => (
                  <th key={label} scope="col" className="px-[16px] py-[15px] font-[600] whitespace-nowrap">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="[&_tr>*]:px-[16px] [&_tr>*]:py-[18px] [&_tr>*]:align-middle">
              {versions.map((version) => {
                const editable = version.status === "DRAFT" && test.visibility !== "ARCHIVED";
                const href = versionUrl(version.id);
                return (
                  <tr
                    key={version.id}
                    className={`border-t border-solid border-[color:var(--border)] hover:bg-[var(--background)] focus-within:bg-[var(--background)] ${themeTransition}`}
                  >
                    <th scope="row" className="font-[600] whitespace-nowrap">
                      Phiên bản {version.version_number}
                      {version.id === test.current_version?.id && (
                        <small className="mt-[6px] block text-[13px] font-[500] text-[color:var(--primary)]">Hiện hành</small>
                      )}
                    </th>
                    <td><StatusBadge status={version.status} /></td>
                    <td><ModeBadges modes={version.modes} /></td>
                    <td className="whitespace-nowrap tabular-nums">{version.attempt_count.toLocaleString("vi-VN")} lượt</td>
                    <td className="text-[14px]">
                      {dateLabel(version.created_at)}
                      <small className="mt-[6px] block text-[13px] text-[color:var(--text-muted)]">
                        {version.published_at ? "Xuất bản: " + dateLabel(version.published_at) : "Chưa xuất bản"}
                      </small>
                    </td>
                    <td>
                      <div className="flex min-w-[150px] [&>a]:text-[14px]! flex-wrap items-center gap-x-[14px] gap-y-[6px]">
                        <Link className={editable ? smallPrimary : smallSecondary} href={href}>
                          <AdminIcon name={editable ? "edit" : "book"} />{editable ? "Soạn nội dung" : "Xem nội dung"}
                        </Link>
                        <Link className={`${textLink} text-[14px]`} href={href + "/preview"}>
                          <AdminIcon name="eye" />Xem trước
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
