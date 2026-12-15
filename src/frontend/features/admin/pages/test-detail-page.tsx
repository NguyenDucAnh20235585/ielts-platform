"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { FoundationTheme } from "@/frontend/features/foundation/foundation-theme";
import { Badge, SkillBadge } from "@/frontend/features/student/components/ui";
import { adminApi, adminError, body, useAdminResource } from "../client-api";
import { dateLabel, versionUrl, type AdminTest, type TestDetail, type VersionEditor } from "../client-types";
import { AdminIcon } from "../components/admin-icons";
import { AdminShell } from "../components/admin-shell";
import { Alert, Empty, ModeBadges, StatusBadge } from "../components/admin-ui";
import { TestActions } from "../components/test-actions";
import { useAdmin, useDraftGuard } from "../state/admin-context";

const accessLabels = { PUBLIC: "Công khai", PRIVATE: "Riêng tư", ASSIGNED: "Được giao" };
const themeTransition = "motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]";
const panel = `min-w-0 rounded-[14px] border border-solid border-[color:var(--border)] bg-[var(--surface)] ${themeTransition}`;
const card = `${panel} @container grid grid-cols-1 gap-[22px] p-[24px] [&_[data-admin-alert]]:my-0 [@media(max-width:600px)]:gap-[18px] [@media(max-width:600px)]:p-[18px]`;
const button = [
  "inline-flex items-center justify-center gap-[8px] rounded-[8px] border border-solid font-[600]! leading-[1.6]!",
  "disabled:cursor-not-allowed! disabled:opacity-50",
  themeTransition,
].join(" ");
const action = `${button} min-h-[44px] px-[16px] py-[10px] text-[13px]!`;
const smallAction = `${button} min-h-[36px] px-[10px] py-[7px] text-[12px]! whitespace-nowrap`;
const primaryColors = "border-[color:var(--primary)] bg-[var(--primary)] text-[color:var(--on-primary)]! hover:not-disabled:border-[color:var(--primary-hover)] hover:not-disabled:bg-[var(--primary-hover)]";
const secondaryColors = "border-[color:var(--control-border)] bg-[var(--surface)] text-[color:var(--text)]! hover:not-disabled:border-[color:var(--brand-accent)] hover:not-disabled:bg-[var(--surface-hover)]";
const textLink = "inline-flex min-h-[36px] w-fit items-center gap-[6px] rounded-[4px] font-[600] text-[color:var(--primary)]! hover:underline! hover:underline-offset-4";
const control = [
  "min-h-[44px] w-full min-w-0 rounded-[8px] border border-solid border-[color:var(--control-border)] bg-[var(--background)] px-[12px] py-[10px]",
  "text-[13px]! leading-[1.6]! text-[color:var(--text)] enabled:hover:border-[color:var(--brand-accent)] focus:border-[color:var(--brand-accent)]",
  "disabled:cursor-not-allowed disabled:border-[color:var(--border)] disabled:text-[color:var(--text-muted)]",
  themeTransition,
].join(" ");

export function AdminTestDetailPage({ testId }: { testId: string }) {
  const resource = useAdminResource<TestDetail>("/api/admin/tests/" + encodeURIComponent(testId));
  const detail = resource.data;
  const candidate = detail && detail.versions.every((version) => version.status === "DRAFT") ? detail.test.draft_version : null;
  const draft = useAdminResource<VersionEditor>(candidate ? "/api/admin/test-versions/" + candidate.id : null);
  const canChangeType = Boolean(candidate && draft.data && draft.data.sections.length === 0 && !draft.loading && !draft.error);

  return (
    <FoundationTheme>
      <div className="contents [&_main]:[color-scheme:inherit] [&_main_:focus-visible]:[outline:3px_solid_var(--brand-accent)]! [&_main_:focus-visible]:outline-offset-[5px]!">
        <AdminShell title="Chi tiết đề">
          <Link className={`${textLink} text-[13px]`} href="/admin/tests">
            <AdminIcon name="back" />Danh sách đề
          </Link>

          {resource.loading ? (
            <Empty loading title="Đang tải thông tin đề…" />
          ) : resource.error ? (
            <Empty title="Chưa thể tải đề" description={resource.error} onRetry={() => void resource.refresh()} />
          ) : detail && (
            <>
              <TestHeader detail={detail} onRefresh={resource.refresh} />
              <MetadataForm
                key={detail.test.updated_at}
                test={detail.test}
                canChangeType={canChangeType}
                onSaved={resource.refresh}
              />
              {draft.error && (
                <Alert danger>
                  Chưa kiểm tra được điều kiện đổi kỹ năng.{" "}
                  <button className="rounded-[4px] font-[600]! underline underline-offset-4" type="button" onClick={() => void draft.refresh()}>
                    Thử lại
                  </button>
                </Alert>
              )}
              <VersionList detail={detail} />
            </>
          )}
        </AdminShell>
      </div>
    </FoundationTheme>
  );
}

function TestHeader({ detail, onRefresh }: { detail: TestDetail; onRefresh: () => Promise<unknown> }) {
  const { test, versions } = detail;
  const preview = test.current_version ?? test.draft_version ?? versions[0];

  return (
    <section aria-labelledby="test-title" className={`${panel} @container p-[26px] [@media(max-width:600px)]:p-[20px]`}>
      <div className="flex flex-col gap-[22px] @min-[800px]:flex-row @min-[800px]:items-start @min-[800px]:justify-between">
        <div className="grid min-w-0 gap-[10px] [overflow-wrap:anywhere]">
          <div className="flex flex-wrap items-center gap-[6px]">
            <SkillBadge type={test.type} />
            <StatusBadge status={test.status} />
          </div>
          <h1 id="test-title" className="text-[clamp(25px,2.4vw,32px)]! font-[700]! leading-[1.4]! tracking-[-0.7px]! text-[color:var(--text)]!">
            {test.title}
          </h1>
          <p className="text-[13px] leading-[1.8] text-[color:var(--text-muted)]">{test.description || "Chưa có mô tả đề thi."}</p>
          <small className="text-[12px] text-[color:var(--text-muted)]">Cập nhật {dateLabel(test.updated_at)}</small>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-[10px] @min-[800px]:flex-col @min-[800px]:items-end">
          {preview && (
            <Link className={`${action} ${secondaryColors} @max-[410px]:w-full`} href={versionUrl(preview.id) + "/preview"}>
              <AdminIcon name="eye" />Xem trước
            </Link>
          )}
          <TestActions test={test} onComplete={onRefresh} />
        </div>
      </div>
    </section>
  );
}

function SectionHeading({ icon, title, description, children }: {
  icon: "settings" | "history";
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-[12px]">
      <span className={`grid size-[40px] shrink-0 place-items-center rounded-[9px] bg-[var(--secondary)] text-[color:var(--on-secondary)] ${themeTransition}`}>
        <AdminIcon name={icon} width="20" height="20" />
      </span>
      <div className="min-w-0 flex-[1_1_180px]">
        <h2 className="text-[20px]! font-[600]! leading-[1.5]! [@media(max-width:600px)]:text-[18px]!">{title}</h2>
        <p className="mt-[4px]! text-[13px] leading-[1.8] text-[color:var(--text-muted)]">{description}</p>
      </div>
      {children}
    </div>
  );
}

function MetadataForm({ test, canChangeType, onSaved }: {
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
    <form className={card} onSubmit={submit} aria-busy={busy}>
      <SectionHeading icon="settings" title="Thông tin chung" description="Tên và mô tả hiển thị trong danh sách đề dành cho học viên." />
      {error && <Alert danger>{error}</Alert>}
      <fieldset disabled={busy} className="grid gap-[20px] text-[13px]">
        <div className="grid items-start gap-[18px] @min-[640px]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <label className="grid min-w-0 gap-[8px]">
            <span className="flex items-center gap-[5px] font-[500]">
              Tên đề thi <b className="text-[color:var(--danger)]">*</b>
              <small className="ml-auto text-[11px] font-[400] text-[color:var(--text-muted)]">{title.length}/200</small>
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
              className={`${control} enabled:cursor-pointer`}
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
            <small className="text-[11px] leading-[1.7] text-[color:var(--text-muted)]">Chỉ đổi khi đề chưa từng xuất bản và chưa có section.</small>
          </label>
        </div>
        <label className="grid min-w-0 gap-[8px]">
          <span className="font-[500]">Mô tả đề thi</span>
          <textarea
            className={`${control} resize-y`}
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

      <dl className={[
        "grid gap-[14px] rounded-[10px] bg-[var(--surface-hover)] p-[18px] @min-[520px]:grid-cols-3",
        "[&_dt]:text-[11px] [&_dt]:text-[color:var(--text-muted)] [&_dd]:mt-[4px] [&_dd]:text-[12px] [&_dd]:font-[600] [&_dd]:[overflow-wrap:anywhere]",
        themeTransition,
      ].join(" ")}>
        <div>
          <dt>Quyền truy cập</dt>
          <dd>{accessLabels[test.access_type]}</dd>
        </div>
        <div>
          <dt>Ngày tạo</dt>
          <dd>{dateLabel(test.created_at)}</dd>
        </div>
        <div>
          <dt>Phiên bản hiện hành</dt>
          <dd>{test.current_version ? "Phiên bản " + test.current_version.version_number : "Chưa xuất bản"}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center justify-end gap-[12px] @max-[520px]:[&>button]:w-full">
        <span role="status" className="mr-auto text-[12px] text-[color:var(--text-muted)] @max-[520px]:w-full">
          {dirty ? "Có thay đổi chưa lưu" : "Thông tin đã lưu"}
        </span>
        <button className={`${action} ${secondaryColors}`} type="button" disabled={busy || !dirty} onClick={cancelChanges}>
          Hủy thay đổi
        </button>
        <button className={`${action} ${primaryColors}`} type="submit" disabled={busy || !dirty}>
          <AdminIcon name="save" />{busy ? "Đang lưu…" : "Lưu thông tin"}
        </button>
      </div>
    </form>
  );
}

function VersionList({ detail }: { detail: TestDetail }) {
  const { test, versions } = detail;
  return (
    <section className={card}>
      <SectionHeading icon="history" title="Danh sách phiên bản" description="Nội dung và kết quả được giữ theo từng phiên bản của đề.">
        <Badge>{versions.length} phiên bản</Badge>
      </SectionHeading>

      {versions.length === 0 ? (
        <Empty title="Chưa có phiên bản" />
      ) : (
        <div
          role="region"
          aria-label="Danh sách phiên bản"
          tabIndex={0}
          className="min-w-0 overflow-x-auto rounded-[12px] border border-solid border-[color:var(--border)] [scrollbar-width:thin]"
        >
          <table className="w-full min-w-[900px] border-collapse text-left text-[13px]">
            <caption className="sr-only">Danh sách phiên bản của {test.title}</caption>
            <thead className={`bg-[var(--surface-hover)] text-[11px] tracking-[0.3px] text-[color:var(--text-muted)] uppercase ${themeTransition}`}>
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
                        <small className="mt-[6px] block text-[11px] font-[500] text-[color:var(--primary)]">Hiện hành</small>
                      )}
                    </th>
                    <td><StatusBadge status={version.status} /></td>
                    <td><ModeBadges modes={version.modes} /></td>
                    <td className="whitespace-nowrap tabular-nums">{version.attempt_count.toLocaleString("vi-VN")} lượt</td>
                    <td className="text-[12px]">
                      {dateLabel(version.created_at)}
                      <small className="mt-[6px] block text-[11px] text-[color:var(--text-muted)]">
                        {version.published_at ? "Xuất bản: " + dateLabel(version.published_at) : "Chưa xuất bản"}
                      </small>
                    </td>
                    <td>
                      <div className="flex min-w-[150px] flex-wrap items-center gap-x-[14px] gap-y-[6px]">
                        <Link className={`${smallAction} ${editable ? primaryColors : secondaryColors}`} href={href}>
                          <AdminIcon name={editable ? "edit" : "book"} />{editable ? "Soạn nội dung" : "Xem nội dung"}
                        </Link>
                        <Link className={`${textLink} text-[12px]`} href={href + "/preview"}>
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
      <Alert>Xuất bản một phiên bản mới không thay đổi lượt làm và kết quả đã lưu của phiên bản cũ.</Alert>
    </section>
  );
}
