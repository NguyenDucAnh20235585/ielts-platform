"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, type SyntheticEvent } from "react";
import { useAdminResource } from "../client-api";
import type { TestList } from "../client-types";

export const catalogueSkills = [
  { value: "READING", label: "Reading" },
  { value: "LISTENING", label: "Listening" },
] as const;

export const catalogueStatuses = [
  { value: "DRAFT", label: "Bản nháp" },
  { value: "PUBLISHED", label: "Đã xuất bản" },
  { value: "HIDDEN", label: "Đang ẩn" },
  { value: "ARCHIVED", label: "Đã lưu trữ" },
] as const;

export const pageSizes = [5, 10, 20, 50];

type CatalogueQuery = {
  type: string;
  status: string;
  search: string;
  page: number;
  limit: number;
};

function buildQuery({ type, status, search, page, limit }: CatalogueQuery) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (type) query.set("type", type);
  if (status) query.set("status", status);
  if (search) query.set("search", search);
  return query.toString();
}

export function useAdminCatalogue() {
  const params = useSearchParams();
  const type = catalogueSkills.find((skill) => skill.value === params.get("type"))?.value ?? "";
  const status = catalogueStatuses.find((item) => item.value === params.get("status"))?.value ?? "";
  const search = (params.get("search") ?? "").slice(0, 100).trim();
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "", 10) || 1);
  const limit = pageSizes.find((size) => size === Number(params.get("limit"))) ?? 10;
  const query = buildQuery({ type, status, search, page, limit });
  const resource = useAdminResource<TestList>("/api/admin/tests?" + query);

  const searchInput = useRef<HTMLInputElement>(null);
  const searchTimer = useRef<number | undefined>(undefined);

  // Keep the input mounted while typing, and follow back/forward or shell navigation.
  useEffect(() => {
    const input = searchInput.current;
    if (input && input.value.trim() !== search) input.value = search;
    return () => window.clearTimeout(searchTimer.current);
  }, [query, search]);

  function update(changes: Partial<Omit<CatalogueQuery, "search">> = {}) {
    window.clearTimeout(searchTimer.current);
    const term = searchInput.current?.value.trim() ?? search;
    const next = buildQuery({
      type: changes.type ?? type,
      status: changes.status ?? status,
      search: term,
      page: term === search ? changes.page ?? 1 : 1,
      limit: changes.limit ?? limit,
    });
    if (next !== query) window.history.replaceState(null, "", "/admin/tests?" + next);
  }

  function scheduleSearch(event: SyntheticEvent<HTMLInputElement>) {
    window.clearTimeout(searchTimer.current);
    if (event.nativeEvent instanceof InputEvent && event.nativeEvent.isComposing) return;
    const term = searchInput.current?.value.trim();
    if (term === search) return;
    if (term) searchTimer.current = window.setTimeout(() => update(), 300);
    else update();
  }

  function clearFilters() {
    window.clearTimeout(searchTimer.current);
    if (searchInput.current) searchInput.current.value = "";
    window.history.replaceState(null, "", "/admin/tests");
  }

  return {
    resource,
    filters: {
      type, status, search, searchInput, scheduleSearch, update, clearFilters,
      active: Boolean(type || status || search),
    },
  };
}
