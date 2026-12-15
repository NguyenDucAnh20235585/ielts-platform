"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FoundationTheme } from "@/frontend/features/foundation/foundation-theme";
import { Pagination, SkillBadge } from "@/frontend/features/student/components/ui";
import { adminApi, adminError, body, useAdminResource } from "../client-api";
import { dateLabel, testUrl, versionUrl, type AdminTest, type TestList, type VersionBrief } from "../client-types";
import { AdminIcon } from "../components/admin-icons";
import { AdminShell } from "../components/admin-shell";
import { Alert, Empty, Modal, ModeBadges, StatusBadge } from "../components/admin-ui";
import { TestActions } from "../components/test-actions";
import { useAdmin, useDraftGuard } from "../state/admin-context";

const skills = [
  { value: "READING", label: "Reading", icon: "book", description: "Biên soạn passage và câu hỏi đọc hiểu." },
  { value: "LISTENING", label: "Listening", icon: "headphones", description: "Biên soạn section, gắn audio và câu hỏi nghe." },
] as const;
const statuses = [
  { value: "DRAFT", label: "Bản nháp" },
  { value: "PUBLISHED", label: "Đã xuất bản" },
  { value: "HIDDEN", label: "Đang ẩn" },
  { value: "ARCHIVED", label: "Đã lưu trữ" },
];
const pageSizes = [5, 10, 20, 50];
type Filter = (changes: Record<string, string>) => void;

const themeTransition = "motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]";
const panel = `min-w-0 rounded-[14px] border border-solid border-[color:var(--border)] bg-[var(--surface)] ${themeTransition}`;
const button = [
  "inline-flex min-h-[44px] items-center justify-center gap-[8px] rounded-[8px] border border-solid px-[16px] py-[10px]",
  "text-[13px]! font-[600]! leading-[1.6]! disabled:cursor-not-allowed! disabled:opacity-50",
  themeTransition,
].join(" ");
const primaryButton = `${button} border-[color:var(--primary)] bg-[var(--primary)] text-[color:var(--on-primary)] enabled:hover:border-[color:var(--primary-hover)] enabled:hover:bg-[var(--primary-hover)]`;
const secondaryColors = "border-[color:var(--control-border)] bg-[var(--surface)] text-[color:var(--text)]! hover:border-[color:var(--brand-accent)] hover:bg-[var(--surface-hover)]";
const secondaryButton = `${button} ${secondaryColors}`;
const control = [
  "min-h-[44px] min-w-0 rounded-[8px] border border-solid border-[color:var(--control-border)] bg-[var(--background)] px-[12px] py-[10px]",
  "text-[color:var(--text)] leading-[1.6]! hover:border-[color:var(--brand-accent)] focus:border-[color:var(--brand-accent)]",
  "disabled:cursor-not-allowed disabled:opacity-60 placeholder:text-[color:var(--text-muted)]",
  themeTransition,
].join(" ");
const selectClassName = `${control} cursor-pointer text-[12px]!`;

export function AdminCataloguePage() {
  const router = useRouter();
  const params = useSearchParams();
  const type = skills.find((skill) => skill.value === params.get("type"))?.value ?? "";
  const status = statuses.find((option) => option.value === params.get("status"))?.value ?? "";
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const requestedLimit = Number(params.get("limit"));
  const limit = pageSizes.includes(requestedLimit) ? requestedLimit : 10;
  const search = (params.get("search") ?? "").slice(0, 100);
  const [create, setCreate] = useState(false);

  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (type) query.set("type", type);
  if (status) query.set("status", status);
  if (search) query.set("search", search);
  const resource = useAdminResource<TestList>("/api/admin/tests?" + query.toString());

  function filter(changes: Record<string, string>) {
    const next = new URLSearchParams(query);
    next.set("page", "1");
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    router.replace("/admin/tests?" + next.toString(), { scroll: false });
  }

  return (
    <FoundationTheme>
      <div className="contents [&_main]:[color-scheme:inherit] [&_main_:focus-visible]:[outline:3px_solid_var(--brand-accent)]! [&_main_:focus-visible]:outline-offset-[5px]!">
        <AdminShell skill={type}>
          <section
            aria-labelledby="catalogue-heading"
            className={`${panel} flex items-center justify-between gap-[24px] p-[26px] [@media(max-width:600px)]:flex-col [@media(max-width:600px)]:items-stretch [@media(max-width:600px)]:gap-[18px] [@media(max-width:600px)]:p-[20px]`}
          >
            <div className="grid min-w-0 gap-[6px]">
              <span className="text-[11px] font-[600] tracking-[1px] text-[color:var(--primary)] uppercase">Không gian quản trị</span>
              <h1 id="catalogue-heading" className="text-[clamp(25px,2.4vw,32px)]! font-[700]! leading-[1.4]! tracking-[-0.7px]! text-[color:var(--text)]!">
                Quản lý đề thi
              </h1>
              <p className="text-[13px] leading-[1.8] text-[color:var(--text-muted)]">Biên soạn và xuất bản đề IELTS Reading &amp; Listening.</p>
            </div>
            <button className={`${primaryButton} shrink-0`} type="button" onClick={() => setCreate(true)}>
              <AdminIcon name="plus" />Tạo đề mới
            </button>
          </section>

          <CatalogueFilters
            key={search}
            search={search}
            type={type}
            status={status}
            onFilter={filter}
            onReset={() => router.replace("/admin/tests", { scroll: false })}
          />

          {resource.loading ? (
            <Empty loading title="Đang tải danh sách đề…" />
          ) : resource.error ? (
            <Empty title="Chưa thể tải danh sách đề" description={resource.error} onRetry={() => void resource.refresh()} />
          ) : resource.data && (
            <CatalogueResults
              list={resource.data}
              filtered={Boolean(search || type || status)}
              onFilter={filter}
              onCreate={() => setCreate(true)}
              onRefresh={resource.refresh}
            />
          )}

          {create && <CreateTest onClose={() => setCreate(false)} onCreated={(id) => router.push(versionUrl(id))} />}
        </AdminShell>
      </div>
    </FoundationTheme>
  );
}

function CatalogueFilters({ search, type, status, onFilter, onReset }: {
  search: string;
  type: string;
  status: string;
  onFilter: Filter;
  onReset: () => void;
}) {
  const [input, setInput] = useState(search);

  return (
    <section className={`${panel} @container p-[16px] [@media(max-width:560px)]:p-[12px]`} aria-label="Lọc danh sách đề">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[12px] @min-[550px]:grid-cols-[auto_minmax(0,1fr)_auto] @min-[800px]:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <form
          role="search"
          className={`col-span-full flex min-w-0 items-center gap-[10px] rounded-[8px] border border-solid border-[color:var(--control-border)] bg-[var(--background)] pr-[4px] pl-[12px] text-[color:var(--text-muted)] focus-within:border-[color:var(--brand-accent)] @min-[800px]:col-span-1 ${themeTransition}`}
          onSubmit={(event) => {
            event.preventDefault();
            onFilter({ search: input.trim() });
          }}
        >
          <AdminIcon name="search" />
          <input
            type="search"
            aria-label="Tìm theo tên đề"
            placeholder="Tìm theo tên đề…"
            className="min-h-[42px] min-w-0 flex-1 rounded-[4px] bg-transparent text-[13px]! text-[color:var(--text)] placeholder:text-[color:var(--text-muted)]"
            value={input}
            maxLength={100}
            onChange={(event) => setInput(event.target.value)}
          />
          <button type="submit" className={`min-h-[34px] rounded-[6px] px-[10px] text-[12px]! font-[600]! text-[color:var(--primary)] hover:bg-[var(--secondary)] ${themeTransition}`}>Tìm</button>
        </form>

        <div role="group" aria-label="Kỹ năng" className={`col-span-full flex gap-[3px] rounded-[8px] bg-[var(--surface-hover)] p-[4px] @min-[550px]:col-span-1 ${themeTransition}`}>
          {[{ value: "", label: "Tất cả" }, ...skills].map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => onFilter({ type: value })}
              className={[
                "min-h-[36px] grow rounded-[6px] px-[8px] py-[8px] text-[12px]! font-[600]! leading-[1.6]! whitespace-nowrap @min-[550px]:px-[12px]",
                "text-[color:var(--text-muted)] hover:text-[color:var(--text)] aria-pressed:bg-[var(--secondary)] aria-pressed:text-[color:var(--on-secondary)]",
                themeTransition,
              ].join(" ")}
            >
              {label}
            </button>
          ))}
        </div>

        <select className={selectClassName} aria-label="Trạng thái đề" value={status} onChange={(event) => onFilter({ status: event.target.value })}>
          <option value="">Tất cả trạng thái</option>
          {statuses.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button
          type="button"
          className={secondaryButton}
          onClick={() => {
            setInput("");
            onReset();
          }}
        >
          <AdminIcon name="replay" />Đặt lại
        </button>
      </div>
    </section>
  );
}

function CatalogueResults({ list, filtered, onFilter, onCreate, onRefresh }: {
  list: TestList;
  filtered: boolean;
  onFilter: Filter;
  onCreate: () => void;
  onRefresh: () => Promise<unknown>;
}) {
  const { items, pagination } = list;
  if (!items.length && pagination.page > 1) {
    return (
      <Empty title="Trang này không có đề" description="Danh sách đã thay đổi. Quay lại trang đầu để xem dữ liệu mới nhất.">
        <button className={primaryButton} type="button" onClick={() => onFilter({ page: "1" })}>
          Về trang đầu<AdminIcon name="back" />
        </button>
      </Empty>
    );
  }
  if (!items.length) {
    return (
      <Empty
        title={filtered ? "Không tìm thấy đề phù hợp" : "Chưa có đề thi"}
        description={filtered ? "Thay đổi bộ lọc hoặc tìm kiếm để xem các đề khác." : "Tạo đề đầu tiên để bắt đầu biên soạn nội dung."}
      >
        <button className={primaryButton} type="button" onClick={onCreate}>
          Tạo đề mới<AdminIcon name="plus" />
        </button>
      </Empty>
    );
  }

  return (
    <>
      <div
        role="region"
        aria-label="Danh sách đề thi"
        tabIndex={0}
        className={`${panel} w-full overflow-x-auto [scrollbar-width:thin]`}
      >
        <table className="w-full min-w-[900px] border-collapse text-left text-[13px]">
          <caption className="sr-only">Danh sách đề thi</caption>
          <thead className={`bg-[var(--surface-hover)] text-[11px] tracking-[0.3px] text-[color:var(--text-muted)] uppercase ${themeTransition}`}>
            <tr>
              {["Tên đề thi", "Kỹ năng", "Trạng thái", "Phiên bản / Chế độ", "Cập nhật", "Thao tác"].map((label) => (
                <th key={label} scope="col" className="px-[16px] py-[15px] font-[600] whitespace-nowrap">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="[&_td]:px-[16px] [&_td]:py-[18px] [&_td]:align-middle">
            {items.map((test) => (
              <tr key={test.id} className={`border-t border-solid border-[color:var(--border)] hover:bg-[var(--background)] focus-within:bg-[var(--background)] ${themeTransition}`}>
                <td className="min-w-[160px]">
                  <Link
                    href={testUrl(test.id)}
                    className="block max-w-[340px] rounded-[4px] font-[600] [overflow-wrap:anywhere] hover:text-[color:var(--primary)]! hover:underline! hover:underline-offset-4"
                  >
                    {test.title}
                  </Link>
                  {test.description && (
                    <p className="mt-[5px]! line-clamp-2 max-w-[290px] text-[11px] leading-[1.8] text-[color:var(--text-muted)] [overflow-wrap:anywhere]">
                      {test.description}
                    </p>
                  )}
                </td>
                <td><SkillBadge type={test.type} /></td>
                <td><StatusBadge status={test.status} /></td>
                <td><CatalogueVersions test={test} /></td>
                <td className="w-[140px] min-w-[120px] text-[11px] text-[color:var(--text-muted)]">{dateLabel(test.updated_at)}</td>
                <td>
                  <div className="flex min-w-[176px] flex-wrap items-center gap-x-[12px] gap-y-[6px]">
                    <Link
                      href={testUrl(test.id)}
                      className={`inline-flex min-h-[36px] items-center gap-[6px] rounded-[8px] border border-solid px-[10px] py-[7px] text-[12px] font-[600] ${secondaryColors} ${themeTransition}`}
                    >
                      Chi tiết<AdminIcon name="chevron" width="14" height="14" />
                    </Link>
                    {test.draft_version && test.visibility !== "ARCHIVED" && (
                      <Link
                        href={versionUrl(test.draft_version.id)}
                        className="inline-flex min-h-[36px] items-center gap-[6px] rounded-[4px] text-[12px] font-[600] text-[color:var(--primary)]! hover:underline! hover:underline-offset-4"
                      >
                        <AdminIcon name="edit" />Soạn nháp
                      </Link>
                    )}
                    <TestActions test={test} compact onComplete={onRefresh} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-[18px] [&>div]:mt-0 [&>div]:flex-1 [@media(max-width:640px)]:[&>div]:basis-full">
        <label className="inline-flex items-center gap-[8px] text-[12px] text-[color:var(--text-muted)]">
          Số dòng
          <select className={selectClassName} value={pagination.limit} onChange={(event) => onFilter({ limit: event.target.value })}>
            {pageSizes.map((size) => <option key={size} value={size}>{size} / trang</option>)}
          </select>
        </label>
        <Pagination pagination={pagination} onPage={(page) => onFilter({ page: String(page) })} />
      </div>
    </>
  );
}

function CatalogueVersions({ test }: { test: AdminTest }) {
  const versions = [test.current_version, test.draft_version].filter((version): version is VersionBrief => Boolean(version));

  return (
    <div className="grid min-w-[170px] gap-[12px] text-[11px]">
      {versions.map((version) => (
        <div key={version.id} className="grid gap-[5px]">
          <span>
            Phiên bản {version.version_number}{" "}
            <small className="text-[11px] text-[color:var(--text-muted)]">{version.status === "DRAFT" ? "· Bản nháp" : "· Hiện hành"}</small>
          </span>
          <ModeBadges modes={version.modes} />
        </div>
      ))}
      {!versions.length && <span className="text-[12px] text-[color:var(--text-muted)]">Xem danh sách phiên bản</span>}
    </div>
  );
}

function CreateTest({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const { confirmLeave, setDirty } = useAdmin();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<AdminTest["type"]>("READING");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useDraftGuard(Boolean(title || description || type === "LISTENING"));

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
      const data = await adminApi<{ test: AdminTest; test_version: VersionBrief }>("/api/admin/tests", {
        method: "POST",
        ...body({ title: title.trim(), type, description: description.trim() || null }),
      });
      setDirty(false);
      onCreated(data.test_version.id);
    } catch (err) {
      setError(adminError(err));
      setBusy(false);
    }
  }

  return (
    <Modal title="Tạo đề thi mới" description="Khởi tạo bản nháp để biên soạn nội dung." busy={busy} onClose={() => confirmLeave(onClose)}>
      <form onSubmit={submit}>
        <div className="grid gap-[14px] px-[24px] pt-[12px] pb-[24px] [&_[data-admin-alert]]:my-0 [@media(max-width:560px)]:px-[18px] [@media(max-width:560px)]:pb-[20px]">
          <Alert>
            Hệ thống sẽ tạo <strong>Phiên bản 1</strong> ở trạng thái <strong>Bản nháp</strong>. Bạn có thể thêm section và câu hỏi sau khi tạo đề.
          </Alert>
          {error && <Alert danger>{error}</Alert>}
          <fieldset disabled={busy} className="flex min-w-0 flex-col gap-[20px] text-[13px]">
            <label className="grid gap-[8px]">
              <span className="flex items-center gap-[5px] font-[500]">
                Tên đề thi <b className="text-[color:var(--danger)]">*</b>
                <small className="ml-auto text-[11px] font-[400] text-[color:var(--text-muted)]">{title.length}/200</small>
              </span>
              <input
                autoFocus
                required
                maxLength={200}
                className={control}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Ví dụ: Reading Practice — Environment"
              />
            </label>

            <fieldset>
              <legend className="mb-[9px] font-[500]">Kỹ năng <b className="text-[color:var(--danger)]">*</b></legend>
              <div className="grid grid-cols-2 gap-[12px] [@media(max-width:420px)]:grid-cols-1">
                {skills.map((skill) => (
                  <label
                    key={skill.value}
                    className={[
                      "grid min-w-0 cursor-pointer grid-cols-[1fr_auto] items-center gap-[8px] rounded-[10px] border-2 border-solid p-[16px]",
                      "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 [@media(max-width:560px)]:p-[12px]",
                      type === skill.value
                        ? "border-[color:var(--primary)] bg-[var(--surface-hover)]"
                        : "border-[color:var(--border)] bg-[var(--background)] hover:border-[color:var(--control-border)]",
                      themeTransition,
                    ].join(" ")}
                  >
                    <AdminIcon name={skill.icon} className="text-[color:var(--primary)]" width="26" height="26" />
                    <input
                      type="radio"
                      className="size-[16px] cursor-pointer accent-[var(--primary)]"
                      name="new-test-skill"
                      value={skill.value}
                      checked={type === skill.value}
                      onChange={() => setType(skill.value)}
                    />
                    <strong className="col-span-full [font-family:var(--serif)] text-[19px] font-[700]">{skill.label}</strong>
                    <small className="col-span-full text-[11px] leading-[1.7] text-[color:var(--text-muted)]">{skill.description}</small>
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="grid gap-[8px]">
              <span className="flex items-center justify-between gap-[5px] font-[500]">
                Mô tả đề thi <small className="text-[11px] font-[400] text-[color:var(--text-muted)]">Tùy chọn</small>
              </span>
              <textarea
                className={`${control} resize-y`}
                rows={3}
                maxLength={5000}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Chủ đề và nội dung của đề…"
              />
            </label>
          </fieldset>
        </div>
        <footer className={[
          "flex flex-wrap items-center justify-end gap-[10px] border-t border-solid border-[color:var(--border)] bg-[var(--background)] px-[24px] py-[16px]",
          "[@media(max-width:560px)]:px-[18px] [@media(max-width:560px)]:py-[14px] [@media(max-width:560px)]:[&>button]:w-full",
          themeTransition,
        ].join(" ")}>
          <button className={secondaryButton} type="button" disabled={busy} onClick={() => confirmLeave(onClose)}>Hủy</button>
          <button className={primaryButton} type="submit" disabled={busy}>
            {busy ? "Đang tạo…" : "Tạo đề & Soạn nội dung"}<AdminIcon name="arrow" />
          </button>
        </footer>
      </form>
    </Modal>
  );
}
