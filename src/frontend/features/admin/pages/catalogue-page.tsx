"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Pagination } from "@/frontend/features/student/components/ui";
import { adminApi, adminError, body, useAdminResource } from "../client-api";
import { testUrl, versionUrl, type AdminTest, type TestList, type VersionBrief } from "../client-types";
import { AdminIcon } from "../components/admin-icons";
import { AdminShell } from "../components/admin-shell";
import {
  control,
  filterSelect,
  modalFooter,

  panel,
  primaryButton,
  secondaryButton,
  themeTransition,
} from "../components/admin-styles";
import { Alert, Empty, Modal, StatusBadge } from "../components/admin-ui";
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

function catalogueDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const day = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(date);

  const time = new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(date);

  return `${day} ${time}`;
}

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
    <AdminShell skill={type} title={type === "READING" ? "Đề Reading" : type === "LISTENING" ? "Đề Listening" : "Tất cả đề thi"}>
      <section
        aria-labelledby="catalogue-heading"
        className="flex min-w-0 flex-wrap items-center justify-between gap-4 py-1"
      >
        <div className="grid min-w-0 gap-[6px]">

          <h1 id="catalogue-heading" className="text-[28px] font-bold leading-[1.4] tracking-[-0.5px] [overflow-wrap:anywhere] [@media(max-width:600px)]:text-[24px]">
            Quản lý đề thi
          </h1>
          <p className="text-[13px] leading-[1.8] text-[color:var(--text-muted)]">Biên soạn và xuất bản đề IELTS Reading &amp; Listening.</p>
        </div>
        <button className={`${primaryButton} shrink-0`} type="button" onClick={() => setCreate(true)}>
          <AdminIcon name="plus" />Tạo đề mới
        </button>
      </section>

      <section className={`${panel} overflow-hidden`}>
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
          onReset={() => router.replace("/admin/tests", { scroll: false })}
          onRefresh={resource.refresh}
        />
      )}

      </section>

      {create && <CreateTest onClose={() => setCreate(false)} onCreated={(id) => router.push(versionUrl(id))} />}
    </AdminShell>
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
    <section className="@container border-b border-solid border-[color:var(--border)] p-3" aria-label="Lọc danh sách đề">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[12px] @min-[550px]:grid-cols-[auto_minmax(0,1fr)_auto] @min-[800px]:grid-cols-[minmax(0,480px)_auto_auto_auto] @min-[800px]:justify-start">
        <form
          role="search"
          className={`col-span-full flex h-[40px] min-w-0 items-center gap-[6px] rounded-[8px] border border-solid border-[color:var(--control-border)] bg-[var(--background)] pr-[3px] pl-[12px] text-[color:var(--text-muted)] focus-within:border-[color:var(--brand-accent)] focus-within:ring-2 focus-within:ring-[var(--brand-accent)] @min-[800px]:col-span-1 ${themeTransition}`}
          onSubmit={(event) => {
            event.preventDefault();
            onFilter({ search: input.trim() });
          }}
        >

          <input
            type="search"
            data-workspace-local-focus
            aria-label="Tìm theo tên đề"
            placeholder="Tìm theo tên đề…"
            className="h-[36px] min-w-0 flex-1 rounded-[4px] border-0 bg-transparent p-0 text-[13px]! text-[color:var(--text)] outline-none! focus:outline-none! focus-visible:outline-none! placeholder:text-[color:var(--text-muted)]"
            value={input}
            maxLength={100}
            onChange={(event) => setInput(event.target.value)}
          />
          <button
            type="submit"
            aria-label="Tìm kiếm"
            title="Tìm kiếm"
            className={`grid size-[32px] shrink-0 place-items-center rounded-[6px] bg-[var(--secondary)] text-[color:var(--on-secondary)] hover:bg-[var(--surface-hover)] ${themeTransition}`}
          >
            <AdminIcon name="search" width="18" height="18" />
          </button>
        </form>

        <div role="group" aria-label="Kỹ năng" className={`col-span-full flex h-[40px] items-center gap-[3px] rounded-[8px] bg-[var(--surface-hover)] p-[4px] @min-[550px]:col-span-1 ${themeTransition}`}>
          {[{ value: "", label: "Tất cả" }, ...skills].map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => onFilter({ type: value })}
              className={[
                "h-[32px] grow rounded-[6px] px-[8px] py-0 text-[12px]! font-[600]! leading-[1.6]! whitespace-nowrap @min-[550px]:px-[12px]",
                "text-[color:var(--text-muted)] hover:text-[color:var(--text)] aria-pressed:bg-[var(--primary)] aria-pressed:text-[color:var(--on-primary)]",
                themeTransition,
              ].join(" ")}
            >
              {label}
            </button>
          ))}
        </div>

        <select className={`${filterSelect} h-[40px] min-h-[40px]! py-0!`} aria-label="Trạng thái đề" value={status} onChange={(event) => onFilter({ status: event.target.value })}>
          <option value="">Tất cả trạng thái</option>
          {statuses.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button
          type="button"
          className="h-[40px] rounded-[8px] px-3 text-[12px] font-semibold text-[color:var(--text-muted)] enabled:hover:bg-[var(--surface-hover)]"
          disabled={!search && !type && !status && !input}
          onClick={() => {
            setInput("");
            onReset();
          }}
        >
          Đặt lại
        </button>
      </div>
    </section>
  );
}

function CatalogueResults({ list, filtered, onFilter, onCreate, onReset, onRefresh }: {
  list: TestList;
  filtered: boolean;
  onFilter: Filter;
  onCreate: () => void;
  onReset: () => void;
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
        <button className={primaryButton} type="button" onClick={filtered ? onReset : onCreate}>
          {filtered ? "Đặt lại bộ lọc" : "Tạo đề mới"}
          <AdminIcon name={filtered ? "replay" : "plus"} />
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
        className="w-full overflow-x-auto [scrollbar-width:thin]"
      >
        <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
          <caption className="sr-only">Danh sách đề thi</caption>
          <thead className={`bg-[var(--surface-hover)] text-[11px] tracking-[0.3px] text-[color:var(--text-muted)] uppercase ${themeTransition}`}>
            <tr>
              {["Tên đề thi", "Trạng thái", "Phiên bản", "Cập nhật", "Thao tác"].map((label) => (
                <th key={label} scope="col" className="px-[14px] py-[12px] font-[600] whitespace-nowrap">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="[&_td]:px-[14px] [&_td]:py-[10px] [&_td]:align-middle">
            {items.map((test) => (
              <tr key={test.id} className={`border-t border-solid border-[color:var(--border)] hover:bg-[var(--background)] focus-within:bg-[var(--background)] ${themeTransition}`}>
                <td className="min-w-[160px]">
                  <Link
                    href={testUrl(test.id)}
                    title={test.title}
                    className="line-clamp-2 max-w-[340px] rounded-[4px] font-[600] [overflow-wrap:anywhere] hover:text-[color:var(--primary)]! hover:underline! hover:underline-offset-4"
                  >
                    {test.title}
                  </Link>
                  <p className="mt-1 text-[12px] text-[color:var(--text-muted)]">
                    {test.type === "READING" ? "Reading" : "Listening"}
                    {(test.current_version ?? test.draft_version)?.modes.length
                      ? ` · ${(test.current_version ?? test.draft_version)?.modes.map((mode) => mode === "MOCK" ? "Thi thử" : "Luyện tập").join(" · ")}`
                      : " · Chưa bật chế độ"}
                  </p>
                </td>

                <td>
                  {test.status === "DRAFT" ? (
                    <span className="inline-flex w-fit items-center gap-[5px] whitespace-nowrap rounded-[7px] bg-[var(--warning-surface)] px-[9px] py-[3px] text-[11px] font-medium leading-[19px] text-[color:var(--warning)]">
                      <span aria-hidden="true" className="size-[6px] shrink-0 rounded-full bg-current" />
                      Bản nháp
                    </span>
                  ) : (
                    <StatusBadge status={test.status} />
                  )}
                </td>
                <td><CatalogueVersions test={test} /></td>
                <td className="w-[140px] min-w-[120px] whitespace-nowrap text-[12px] tabular-nums text-[color:var(--text-muted)]">{catalogueDate(test.updated_at)}</td>
                <td>
                  <div className="flex min-w-[100px] items-center gap-2 whitespace-nowrap">
                    <Link
                      href={testUrl(test.id)}
                      className="inline-flex min-h-[36px] items-center rounded-md px-1 text-[12px] font-semibold text-[color:var(--primary)]! hover:underline!"
                    >
                      Chi tiết
                    </Link>

                    {test.visibility !== "ARCHIVED" && (
                      <CatalogueActionMenu test={test} onRefresh={onRefresh} />
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-[12px] border-t border-solid border-[color:var(--border)] px-3 py-3 [&>div]:mt-0 [&>div]:flex-1 [@media(max-width:640px)]:[&>div]:basis-full">
        <label className="inline-flex items-center gap-[8px] text-[12px] text-[color:var(--text-muted)]">
          Số dòng
          <select className={filterSelect} value={pagination.limit} onChange={(event) => onFilter({ limit: event.target.value })}>
            {pageSizes.map((size) => <option key={size} value={size}>{size} / trang</option>)}
          </select>
        </label>
        <Pagination pagination={pagination} onPage={(page) => onFilter({ page: String(page) })} />
      </div>
    </>
  );
}

function CatalogueActionMenu({
  test,
  onRefresh,
}: {
  test: AdminTest;
  onRefresh: () => Promise<unknown>;
}) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const popover = popoverRef.current;
    const trigger = triggerRef.current;

    if (!popover || !trigger) return;

    function position() {
      if (!popover || !trigger) return;
      if (!popover.matches(":popover-open")) return;

      const anchor = trigger.getBoundingClientRect();
      const width = popover.offsetWidth;
      const height = popover.offsetHeight;
      const gap = 6;
      const edge = 8;

      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = document.documentElement.clientHeight;

      const left = Math.max(
        edge,
        Math.min(anchor.right - width, viewportWidth - width - edge),
      );

      const below = anchor.bottom + gap;
      const above = anchor.top - height - gap;

      const top =
        below + height <= viewportHeight - edge
          ? below
          : above >= edge
            ? above
            : Math.max(edge, viewportHeight - height - edge);

      popover.style.left = `${left}px`;
      popover.style.top = `${top}px`;
    }

    function syncOpen() {
      if (!popover) return;

      const visible = popover.matches(":popover-open");
      setOpen(visible);

      if (visible) position();
    }

    function closeOnScroll(event: Event) {
      if (!popover) return;
      if (!popover.matches(":popover-open")) return;

      if (event.target instanceof Node && popover.contains(event.target)) {
        return;
      }

      popover.hidePopover();
    }

    popover.addEventListener("toggle", syncOpen);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", closeOnScroll, true);

    return () => {
      popover.removeEventListener("toggle", syncOpen);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", closeOnScroll, true);
    };
  }, []);

  function closePopover() {
    const popover = popoverRef.current;

    if (popover?.matches(":popover-open")) {
      popover.hidePopover();
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        popoverTarget={id}
        aria-expanded={open}
        aria-controls={id}
        aria-label={`Thao tác khác: ${test.title}`}
        title="Thao tác khác"
        className={[
          "grid size-[36px] shrink-0 place-items-center rounded-[6px] text-[20px]",
          "hover:bg-[var(--surface-hover)]",
          open ? "bg-[var(--secondary)]" : "",
          themeTransition,
        ].join(" ")}
      >
        <span aria-hidden="true">⋯</span>
      </button>

      <div
        ref={popoverRef}
        id={id}
        popover="auto"
        role="group"
        aria-label={`Thao tác: ${test.title}`}
        className={[
          "fixed inset-auto m-0 w-[190px] max-w-[calc(100vw-16px)]",
          "max-h-[calc(100dvh-16px)] overflow-y-auto",
          "rounded-[8px] border border-solid border-[color:var(--control-border)]",
          "bg-[var(--surface)] p-[6px] text-[color:var(--text)]",
          "shadow-[0_8px_24px_rgba(0,0,0,0.18)]",
        ].join(" ")}
        onClick={(event) => {
          if (!(event.target instanceof Element)) return;

          const action = event.target.closest("button, a");

          if (action && event.currentTarget.contains(action)) {
            closePopover();
          }
        }}
      >
        <div className="grid gap-1">
          {test.draft_version && (
            <Link
              href={versionUrl(test.draft_version.id)}
              className="flex min-h-[36px] items-center gap-2 rounded-[6px] px-2 text-[12px] font-semibold hover:bg-[var(--surface-hover)]"
            >
              <AdminIcon name="edit" />Soạn nháp
            </Link>
          )}

          <div
            className={[
              "[&>div]:flex-col [&>div]:items-stretch [&>div]:gap-1",
              "[&>div>button]:w-full [&>div>button]:justify-start",
              "[&>div>button]:min-h-[36px] [&>div>button]:rounded-[6px]",
              "[&>div>button]:px-2",
              "[&>div>button]:hover:bg-[var(--surface-hover)]",
              "[&>div>button]:hover:no-underline!",
            ].join(" ")}
          >
            <TestActions test={test} compact onComplete={onRefresh} />
          </div>
        </div>
      </div>
    </>
  );
}

function CatalogueVersions({ test }: { test: AdminTest }) {
  const versions = [test.current_version, test.draft_version].filter(
    (version): version is VersionBrief => Boolean(version),
  );

  if (!versions.length) {
    return (
      <span className="text-[12px] text-[color:var(--text-muted)]">
        Chưa có phiên bản
      </span>
    );
  }

  if (versions.length === 1) {
    const version = versions[0];

    // A hidden or archived test can still have a draft version.
    // Preserve the version state when the test badge does not express it.
    const redundantState =
      (test.status === "DRAFT" && version.status === "DRAFT") ||
      (test.status === "PUBLISHED" && version.status === "PUBLISHED");

    return (
      <div className="grid gap-1 text-[12px]">
        <span className="font-medium">
          Phiên bản {version.version_number}
        </span>
        {!redundantState && (
          <span className="text-[11px] text-[color:var(--text-muted)]">
            {version.status === "DRAFT" ? "Bản nháp" : "Hiện hành"}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="grid min-w-[130px] gap-2 text-[12px]">
      {versions.map((version) => (
        <div key={version.id} className="grid gap-1">
          <span className="font-medium">
            v{version.version_number}{" "}
            <small className="text-[11px] font-normal text-[color:var(--text-muted)]">
              {version.status === "DRAFT" ? "· Bản nháp" : "· Hiện hành"}
            </small>
          </span>

          {version.id !== test.current_version?.id && (
            <span className="text-[11px] text-[color:var(--text-muted)]">
              {version.modes.length
                ? version.modes.map((mode) =>
                    mode === "MOCK" ? "Thi thử" : "Luyện tập",
                  ).join(" · ")
                : "Chưa bật chế độ"}
            </span>
          )}
        </div>
      ))}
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
                className={control}
                rows={3}
                maxLength={5000}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Chủ đề và nội dung của đề…"
              />
            </label>
          </fieldset>
        </div>
        <footer className={modalFooter}>
          <button className={secondaryButton} type="button" disabled={busy} onClick={() => confirmLeave(onClose)}>Hủy</button>
          <button className={primaryButton} type="submit" disabled={busy}>
            {busy ? "Đang tạo…" : "Tạo đề & Soạn nội dung"}<AdminIcon name="arrow" />
          </button>
        </footer>
      </form>
    </Modal>
  );
}
