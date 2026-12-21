"use client";

import Link from "next/link";
import { useState } from "react";
import { foundationClasses } from "@/frontend/features/foundation/foundation-primitives";
import { useAdminResource } from "../client-api";
import type { VersionEditor } from "../client-types";
import { AdminIcon } from "../components/admin-icons";
import { Alert, ConfirmModal, Empty } from "../components/admin-ui";
import { EditorActions } from "../components/editor-actions";
import { SettingsForm } from "../components/settings-form";
import { ValidationPanel } from "../components/validation-panel";
import { WorkspaceContent } from "../components/workspace-content";
import { WorkspaceHeader } from "../components/workspace-header";
import { scrollPane, textButton, workspaceMarkdown } from "../components/workspace-ui";
import { useAdminWorkspace, type AdminWorkspace, type WorkspaceOptions } from "../state/use-admin-workspace";

export function AdminWorkspacePage({ versionId }: { versionId: string }) {
  const url = "/api/admin/test-versions/" + encodeURIComponent(versionId);
  const { data, loading, error, refresh } = useAdminResource<VersionEditor>(url);
  const [message, setMessage] = useState<string | null>(null);

  if (!data) {
    return (
      <main className="mx-auto grid w-[min(660px,calc(100%_-_40px))] gap-6 py-14">
        <Link className={textButton} href="/admin/tests">
          <AdminIcon name="back" />Danh sách đề
        </Link>
        {message && <Alert>{message}. Tải lại để xem nội dung mới nhất.</Alert>}
        <Empty
          loading={loading}
          title={loading ? "Đang tải trình soạn…" : "Chưa thể tải phiên bản"}
          description={error}
          onRetry={error ? () => void refresh() : undefined}
        />
      </main>
    );
  }

  return (
    <WorkspaceEditor
      key={versionId}
      version={data}
      url={url}
      message={message}
      notify={setMessage}
      refresh={refresh}
    />
  );
}

function WorkspaceEditor(props: WorkspaceOptions & { message: string | null }) {
  const editor = useAdminWorkspace(props);
  const { tab, busy, version, readOnly } = editor;

  return (
    <div className={`flex h-dvh min-h-[360px] min-w-0 flex-col overflow-hidden [--passage-font-size:17px] ${workspaceMarkdown}`}>
      <a className={foundationClasses.skipLink} href="#noi-dung-trinh-soan">Chuyển đến nội dung chính</a>
      <WorkspaceHeader editor={editor} message={props.message} />
      <main id="noi-dung-trinh-soan" tabIndex={-1} aria-busy={busy} className="flex min-h-0 min-w-0 flex-1 flex-col">
        {tab === "content" ? (
          <WorkspaceContent editor={editor} />
        ) : tab === "settings" ? (
          <>
            <div className={`${scrollPane} flex-1 px-4 py-5 sm:p-7`} inert={busy}>
              <SettingsForm key={editor.revision} version={version} totalMarks={editor.totalMarks} readOnly={readOnly} onSave={editor.saveSettings} />
            </div>
            {!readOnly && <EditorActions editor={editor} />}
          </>
        ) : (
          <div className={`${scrollPane} flex-1 px-4 py-5 sm:p-7`}>
            <ValidationPanel
              report={editor.report}
              version={version}
              busy={busy}
              readOnly={readOnly}
              onValidate={() => void editor.validate()}
              onLocate={editor.locate}
            />
          </div>
        )}
      </main>
      <WorkspaceDialogs editor={editor} />
    </div>
  );
}

function WorkspaceDialogs({ editor }: { editor: AdminWorkspace }) {
  const { dialog, selection, version, report, target } = editor;
  if (dialog === "delete") {
    const description = {
      section: "Tất cả nhóm, câu hỏi và đáp án trong phần này cũng sẽ bị xóa.",
      group: "Tất cả câu hỏi và đáp án trong nhóm cũng sẽ bị xóa.",
      question: "Đáp án của câu này cũng sẽ bị xóa. Các câu đánh số tự động có thể đổi số.",
    };
    return (
      <ConfirmModal
        title={`Xóa ${selection.title}?`}
        label={`Xóa ${selection.noun}`}
        description={description[target.kind] + (editor.dirty ? " Các thay đổi chưa lưu cũng sẽ bị bỏ." : "")}
        danger
        onClose={editor.closeDialog}
        onConfirm={editor.remove}
      />
    );
  }
  if (dialog !== "publish") return null;
  return (
    <ConfirmModal
      title="Xuất bản phiên bản"
      label="Xuất bản"
      description={[
        `Phiên bản ${version.version_number} của “${version.test.title}” sẽ khóa nội dung và cấu hình.`,
        "Phiên bản hiện hành trước đó sẽ được lưu trữ. Lượt làm và kết quả cũ được giữ nguyên.",
        report?.warnings.length ? `Còn ${report.warnings.length} cảnh báo không chặn xuất bản.` : "",
        version.test.status === "HIDDEN" ? "Đề vẫn được ẩn sau khi xuất bản." : "",
      ].filter(Boolean).join(" ")}
      onClose={editor.closeDialog}
      onConfirm={editor.publish}
    />
  );
}
