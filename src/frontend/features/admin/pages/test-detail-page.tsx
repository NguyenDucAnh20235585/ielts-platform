"use client";

import Link from "next/link";
import { useState } from "react";
import { skillLabel } from "@/frontend/features/student/format";
import { useAdminResource } from "../client-api";
import { dateLabel, type AdminTest, type TestDetail } from "../client-types";
import { AdminIcon } from "../components/admin-icons";
import { AdminShell } from "../components/admin-shell";
import { pageHeading, themeTransition } from "../components/admin-styles";
import { Empty, StatusBadge } from "../components/admin-ui";
import { EditTestDialog } from "../components/edit-test-dialog";
import { TestActions } from "../components/test-actions";
import { TestVersionList } from "../components/test-version-list";

const accessLabels = { PUBLIC: "Công khai", PRIVATE: "Riêng tư", ASSIGNED: "Được giao" };
const textAction = [
  "inline-flex min-h-11 items-center gap-2 rounded-md text-[13px]! font-medium! text-[color:var(--primary)]!",
  "hover:underline! hover:underline-offset-4",
  themeTransition,
].join(" ");

export function AdminTestDetailPage({ testId }: { testId: string }) {
  const { data, loading, error, refresh } = useAdminResource<TestDetail>(
    "/api/admin/tests/" + encodeURIComponent(testId),
  );
  const [editing, setEditing] = useState(false);

  return (
    <AdminShell title="Chi tiết đề">
      <div className="mx-auto flex w-full max-w-[1040px] min-w-0 flex-col gap-5 sm:gap-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <Link href="/admin/tests" className={textAction}>
            <AdminIcon name="back" width="16" height="16" />
            Danh sách đề
          </Link>
          {data && (
            <button type="button" className={textAction} disabled={loading} onClick={() => setEditing(true)}>
              <AdminIcon name="edit" width="16" height="16" />
              Sửa thông tin
            </button>
          )}
        </div>

        {error ? (
          <Empty title="Chưa thể tải đề" description={error} onRetry={() => void refresh()} />
        ) : !data ? (
          <Empty loading title="Đang tải thông tin đề…" />
        ) : (
          <>
            <TestOverview test={data.test} onRefresh={refresh} />
            <TestVersionList detail={data} />
            {editing && (
              <EditTestDialog
                detail={data}
                onClose={() => setEditing(false)}
                onSaved={refresh}
              />
            )}
          </>
        )}
      </div>
    </AdminShell>
  );
}

function TestOverview({ test, onRefresh }: {
  test: AdminTest;
  onRefresh: () => Promise<unknown>;
}) {
  return (
    <section aria-labelledby="test-title" className="grid min-w-0 gap-3 border-b border-solid border-[color:var(--border)] pb-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="inline-flex items-center gap-2 font-medium text-[color:var(--primary)]">
          <AdminIcon name={test.type === "READING" ? "book" : "headphones"} width="18" height="18" />
          {skillLabel(test.type)}
        </span>
        <StatusBadge status={test.status} />
        <span className="text-[13px] text-[color:var(--text-muted)]">
          <span className="sr-only">Quyền truy cập </span>{accessLabels[test.access_type]}
        </span>
      </div>
      <h1 id="test-title" className={pageHeading}>{test.title}</h1>
      {test.description && <TestDescription description={test.description} />}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs leading-relaxed text-[color:var(--text-muted)] tabular-nums">
          <span>Tạo <time dateTime={test.created_at}>{dateLabel(test.created_at)}</time></span>
          <span>Cập nhật <time dateTime={test.updated_at}>{dateLabel(test.updated_at)}</time></span>
        </div>
        <TestActions test={test} compact onComplete={onRefresh} />
      </div>
    </section>
  );
}

function TestDescription({ description }: { description: string }) {
  const [expanded, setExpanded] = useState(false);
  const long = description.length > 220 || description.split("\n").length > 3;

  return (
    <div className="max-w-[76ch] leading-relaxed text-[color:var(--text-muted)] [overflow-wrap:anywhere]">
      <p id="test-description" className="whitespace-pre-line">
        {long && !expanded ? description.replace(/\s+/g, " ").slice(0, 220).trimEnd() + "…" : description}
      </p>
      {long && (
        <button
          type="button"
          className={textAction}
          aria-expanded={expanded}
          aria-controls="test-description"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Thu gọn" : "Xem thêm"}
        </button>
      )}
    </div>
  );
}
