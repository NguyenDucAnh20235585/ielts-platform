"use client";

import { useRef, useState } from "react";
import { Pagination } from "@/frontend/features/student/components/ui";
import { testSkills } from "../client-types";
import { AdminIcon } from "../components/admin-icons";
import { AdminShell } from "../components/admin-shell";
import { filterSelect, pageHeading, primaryButton, secondaryButton, themeTransition } from "../components/admin-styles";
import { Empty } from "../components/admin-ui";
import { CatalogueList } from "../components/catalogue-list";
import { TestMetadataDialog } from "../components/test-metadata-dialog";
import { catalogueStatuses, pageSizes, useAdminCatalogue } from "../state/use-admin-catalogue";

type Catalogue = ReturnType<typeof useAdminCatalogue>;
const skillTabs = [{ value: "", label: "Tất cả" }, ...testSkills];

export function AdminCataloguePage() {
  const catalogue = useAdminCatalogue();
  const { filters, resource } = catalogue;
  const [creating, setCreating] = useState(false);
  const results = useRef<HTMLElement>(null);
  const list = resource.data;
  const pageIsEmpty = list && list.pagination.page > 1 && !list.items.length;

  function showPage(page: number, limit?: number) {
    filters.update({ page, limit });
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ block: "start" });
  }

  return (
    <AdminShell skill={filters.type}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={`${pageHeading} max-[420px]:text-[22px]!`}>Quản lý đề thi</h1>
        <button type="button" className={primaryButton} onClick={() => setCreating(true)}>
          <AdminIcon name="plus" />
          <span>Tạo đề<span className="max-[420px]:sr-only"> mới</span></span>
        </button>
      </header>

      <div className="min-w-0">
        <CatalogueFilters filters={filters} total={pageIsEmpty ? undefined : list?.pagination.total} />
        <section
          ref={results}
          tabIndex={-1}
          aria-labelledby="catalogue-results"
          aria-busy={resource.loading}
          className="min-w-0"
        >
          <h2 id="catalogue-results" className="sr-only">Danh sách đề thi</h2>
          <CatalogueResults catalogue={catalogue} onPage={showPage} onCreate={() => setCreating(true)} />
        </section>
      </div>
      {creating && (
        <TestMetadataDialog mode="create" initialType={filters.type || "READING"} onClose={() => setCreating(false)} />
      )}
    </AdminShell>
  );
}

function CatalogueResults({ catalogue, onPage, onCreate }: {
  catalogue: Catalogue;
  onPage: (page: number, limit?: number) => void;
  onCreate: () => void;
}) {
  const { filters, resource } = catalogue;
  if (resource.error) {
    return <Empty title="Chưa thể tải danh sách đề" description={resource.error} onRetry={() => void resource.refresh()} />;
  }
  if (!resource.data) return <Empty loading title="Đang tải danh sách đề…" />;

  const { items, pagination } = resource.data;
  if (!items.length && pagination.page > 1) {
    return (
      <Empty title="Trang này không còn đề">
        <button type="button" className={secondaryButton} onClick={() => onPage(1)}>
          <AdminIcon name="back" />Về trang đầu
        </button>
      </Empty>
    );
  }
  if (!items.length) {
    return (
      <Empty title={filters.active ? "Không tìm thấy đề phù hợp" : "Chưa có đề thi"}>
        {filters.active ? (
          <button type="button" className={secondaryButton} onClick={filters.clearFilters}>Xóa bộ lọc</button>
        ) : (
          <button type="button" className={primaryButton} onClick={onCreate}>
            <AdminIcon name="plus" />Tạo đề đầu tiên
          </button>
        )}
      </Empty>
    );
  }

  return (
    <>
      <CatalogueList tests={items} onRefresh={resource.refresh} />
      <div className={[
        "mt-4 flex flex-wrap items-center gap-4 max-sm:justify-center",
        "[&>div]:mt-0 [&>div]:flex-1 [&>div]:border-0 [&>div]:bg-transparent [&>div]:p-0 max-sm:[&>div]:basis-full",
      ].join(" ")}>
        <label className="inline-flex items-center gap-2 text-xs text-[color:var(--text-muted)]">
          Số dòng
          <select className={filterSelect} value={pagination.limit} onChange={(event) => onPage(1, Number(event.target.value))}>
            {pageSizes.map((size) => <option key={size} value={size}>{size} / trang</option>)}
          </select>
        </label>
        <Pagination pagination={pagination} onPage={onPage} />
      </div>
    </>
  );
}

function CatalogueFilters({
  filters: { searchInput, search, scheduleSearch, status, active, clearFilters, type, update },
  total,
}: { filters: Catalogue["filters"]; total?: number }) {
  return (
    <section aria-label="Tìm kiếm và lọc đề" className="grid min-w-0 gap-3">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <form
          role="search"
          className="relative min-w-0 flex-1 max-sm:basis-full"
          onSubmit={(event) => {
            event.preventDefault();
            update();
          }}
        >
          <AdminIcon
            name="search"
            width="18"
            height="18"
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[color:var(--text-muted)]"
          />
          <input
            ref={searchInput}
            type="search"
            aria-label="Tìm theo tên đề"
            placeholder="Tìm theo tên đề…"
            maxLength={100}
            defaultValue={search}
            onChange={scheduleSearch}
            onCompositionEnd={scheduleSearch}
            className={[
              "min-h-11 w-full rounded-lg border border-solid border-[color:var(--control-border)] bg-[var(--surface)] pr-4 pl-11",
              "text-[color:var(--text)] placeholder:text-[color:var(--text-muted)] focus:border-[color:var(--primary)] max-sm:text-[16px]!",
              themeTransition,
            ].join(" ")}
          />
        </form>
        <select
          className={`${filterSelect} bg-[var(--surface)]! text-[14px]! max-sm:flex-1 max-sm:text-[16px]!`}
          aria-label="Trạng thái đề"
          value={status}
          onChange={(event) => update({ status: event.target.value })}
        >
          <option value="">Tất cả trạng thái</option>
          {catalogueStatuses.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
        {active && (
          <button
            type="button"
            className={`min-h-11 rounded-md px-2 text-[13px]! font-medium! text-[color:var(--primary)] hover:bg-[var(--surface-hover)] ${themeTransition}`}
            onClick={clearFilters}
          >
            Xóa bộ lọc
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <div role="group" aria-label="Kỹ năng" className="flex flex-wrap gap-x-4 sm:gap-x-6">
          {skillTabs.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => update({ type: value })}
              className={[
                "min-h-11 border-b-2 border-solid border-transparent px-1 font-medium! text-[color:var(--text-muted)]",
                "hover:text-[color:var(--primary)] aria-pressed:border-[color:var(--primary)] aria-pressed:font-semibold! aria-pressed:text-[color:var(--primary)]",
                themeTransition,
              ].join(" ")}
            >
              {label}
            </button>
          ))}
        </div>
        <p role="status" className="py-2 text-[13px] text-[color:var(--text-muted)] tabular-nums">
          {total !== undefined && `${total} đề`}
        </p>
      </div>
    </section>
  );
}
