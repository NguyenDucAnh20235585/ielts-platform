"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FoundationTheme, FoundationThemeToggle } from "@/frontend/features/foundation/foundation-theme";
import { foundationClasses } from "@/frontend/features/foundation/foundation-primitives";
import { Badge, SkillBadge } from "@/frontend/features/student/components/ui";
import { Markdown } from "@/frontend/features/student/components/markdown";
import { AdminIcon } from "../components/admin-icons";
import { useAdmin } from "../state/admin-context";
import { adminApi, adminError, AdminApiError, body, useAdminResource } from "../client-api";
import { Alert, ConfirmModal, Empty, StatusBadge } from "../components/admin-ui";
import { GroupForm, MediaAudio, QuestionForm, SectionForm } from "../components/content-forms";
import { SettingsForm } from "../components/settings-form";
import { ValidationPanel } from "../components/validation-panel";
import {
  numberLabel,
  testUrl,
  versionUrl,
  type VersionEditor,
  type ValidationReport,
  type ValidationIssue,
  type AdminSection,
  type AdminGroup,
  type AdminQuestion,
} from "../client-types";
import {
  ReportBadge,
  iconButton,
  muted,
  scrollPane,
  smallPrimary,
  smallSecondary,
  tabButton,
  textButton,
  themeTransition,
} from "../components/workspace-ui";

type Cursor = { kind: "section" | "group" | "question"; id?: string; sectionId?: string; groupId?: string };
type Tab = "content" | "settings" | "validation";

const tabs = [
  { value: "content", label: "Nội dung", icon: "edit" },
  { value: "settings", label: "Cấu hình Practice/Mock", icon: "settings" },
  { value: "validation", label: "Kiểm tra trước xuất bản", icon: "shield" },
] as const;

export function AdminWorkspacePage({ versionId }: { versionId: string }) {
  const url = "/api/admin/test-versions/" + encodeURIComponent(versionId);
  const resource = useAdminResource<VersionEditor>(url);
  const version = resource.data;
  const [message, setMessage] = useState<string | null>(null);

  return (
    <FoundationTheme>
      <div
        className={[
          "min-w-0 font-sans [--passage-font-size:16px] [&_:focus-visible]:[outline:3px_solid_var(--brand-accent)]! [&_:focus-visible]:outline-offset-[5px]!",
          "[&_[data-workspace-markdown]>*+*]:mt-[12px]! [&_[data-workspace-markdown]_a]:text-[color:var(--primary)]! [&_[data-workspace-markdown]_a]:underline!",
        ].join(" ")}
      >
        {version ? (
          <AdminWorkspaceEditor
            key={versionId}
            url={url}
            version={version}
            resource={resource}
            message={message}
            setMessage={setMessage}
          />
        ) : (
          <main className="mx-auto grid w-[min(660px,calc(100%_-_40px))] gap-[24px] py-[56px]">
            <Link className={textButton} href="/admin/tests">
              <AdminIcon name="back" />
              Danh sách đề
            </Link>
            {message && <Alert>{message} Tải lại nội dung để xem dữ liệu mới nhất.</Alert>}
            <Empty
              loading={resource.loading}
              title={resource.loading ? "Đang tải trình soạn…" : "Chưa thể tải phiên bản"}
              description={resource.error}
              onRetry={resource.error ? () => void resource.refresh() : undefined}
            />
          </main>
        )}
      </div>
    </FoundationTheme>
  );
}

function AdminWorkspaceEditor({
  url,
  version,
  resource,
  message,
  setMessage,
}: {
  url: string;
  version: VersionEditor;
  resource: ReturnType<typeof useAdminResource<VersionEditor>>;
  message: string | null;
  setMessage: (value: string | null) => void;
}) {
  const { user, dirty, setDirty, confirmLeave } = useAdmin();
  // Khởi tạo lựa chọn một lần khi dữ liệu đã tải, giữ nguyên sau mỗi lần lưu.
  const [cursor, setCursor] = useState<Cursor>(() => {
    const section = version.sections[0];
    return section ? { kind: "section", id: section.id, sectionId: section.id } : { kind: "section" };
  });
  const [tab, setTab] = useState<Tab>("content");
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [publish, setPublish] = useState(false);
  const [deleting, setDeleting] = useState<Cursor | null>(null);
  const [treeOpen, setTreeOpen] = useState(false);
  const [showPassage, setShowPassage] = useState(false);
  const treeDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!treeOpen) return;
    const dialog = treeDialog.current;
    const desktop = window.matchMedia("(width > 820px)");
    const close = () => setTreeOpen(false);
    dialog?.showModal();
    desktop.addEventListener("change", close);
    return () => {
      desktop.removeEventListener("change", close);
      dialog?.close();
    };
  }, [treeOpen]);

  const readOnly = version?.status !== "DRAFT" || version.test.status === "ARCHIVED";
  const section = version?.sections.find((item) => item.id === (cursor.kind === "section" ? cursor.id : cursor.sectionId));
  const group = section?.question_groups.find((item) => item.id === (cursor.kind === "group" ? cursor.id : cursor.groupId));
  const question = group?.questions.find((item) => item.id === cursor.id);
  const selectedNode = cursor.kind === "section" ? section : cursor.kind === "group" ? group : question;
  const allQuestions = version?.sections.flatMap((item) => item.question_groups.flatMap((node) => node.questions)) ?? [];
  const totalMarks = allQuestions.reduce((sum, item) => sum + item.marks, 0);

  function select(next: Cursor) {
    if (busy) return;
    confirmLeave(() => {
      setCursor(next);
      setTreeOpen(false);
      setShowPassage(false);
      setError(null);
      setRevision((value) => value + 1);
    });
  }
  function changeTab(next: Tab) {
    if (busy || next === tab) return;
    confirmLeave(() => {
      setTab(next);
      setRevision((value) => value + 1);
      setError(null);
    });
  }
  async function mutate<T>(path: string, method: string, payload?: Record<string, unknown>): Promise<T> {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await adminApi<T>(path, { method, ...(payload ? body(payload) : {}) });
      setDirty(false);
      setReport(null);
      return result;
    } finally {
      setBusy(false);
    }
  }
  async function saved() {
    setBusy(true);
    setMessage("Đã lưu thay đổi.");
    try {
      await resource.refresh();
      setRevision((value) => value + 1);
    } finally {
      setBusy(false);
    }
  }
  async function saveNode(payload: Record<string, unknown>) {
    const kind = cursor.kind;
    const path = cursor.id
      ? kind === "section"
        ? "/api/admin/sections/" + cursor.id
        : kind === "group"
          ? "/api/admin/question-groups/" + cursor.id
          : "/api/admin/questions/" + cursor.id
      : kind === "section"
        ? url + "/sections"
        : kind === "group"
          ? "/api/admin/sections/" + cursor.sectionId + "/question-groups"
          : "/api/admin/question-groups/" + cursor.groupId + "/questions";
    const result = await mutate<AdminSection | AdminGroup | AdminQuestion>(path, cursor.id ? "PATCH" : "POST", payload);
    setCursor({
      ...cursor,
      id: result.id,
      ...(kind === "section" ? { sectionId: result.id } : kind === "group" ? { groupId: result.id } : {}),
    });
    await saved();
  }
  async function validate(openPublish = false) {
    if (busy || dirty) return;
    setBusy(true);
    setError(null);
    try {
      const data = await adminApi<ValidationReport>(url + "/validate", { method: "POST" });
      setReport(data);
      if (openPublish && data.valid && !readOnly) setPublish(true);
      else if (openPublish) setTab("validation");
    } catch (err) {
      setError(adminError(err));
    } finally {
      setBusy(false);
    }
  }
  function locate(issue: ValidationIssue) {
    if (issue.code === "NO_MODE_ENABLED") {
      changeTab("settings");
      return;
    }
    let target: Cursor = { kind: "section" };
    for (const node of version?.sections ?? []) {
      if (node.id === issue.section_id) target = { kind: "section", id: node.id, sectionId: node.id };
      for (const item of node.question_groups) {
        if (item.id === issue.group_id) target = { kind: "group", id: item.id, sectionId: node.id, groupId: item.id };
        const found = item.questions.find((value) => value.id === issue.question_id);
        if (found) target = { kind: "question", id: found.id, sectionId: node.id, groupId: item.id };
      }
    }
    confirmLeave(() => {
      setTab("content");
      setShowPassage(false);
      setCursor(target);
      setRevision((value) => value + 1);
    });
  }
  const kindLabel =
    cursor.kind === "section"
      ? version.test.type === "READING"
        ? "passage"
        : "section"
      : cursor.kind === "group"
        ? "nhóm câu hỏi"
        : "câu hỏi";
  const editorKey = (cursor.id ?? "new") + cursor.kind + revision;

  const pending = busy || resource.loading;
  const reading = version.test.type === "READING";
  const showReference = Boolean(section && showPassage);
  const tree = (
    <ContentTree
      version={version}
      cursor={cursor}
      section={section}
      group={group}
      readOnly={readOnly}
      busy={pending}
      onSelect={select}
    />
  );

  return (
    <div className="flex h-dvh min-h-[520px] min-w-0 flex-col overflow-hidden bg-[var(--background)]" aria-busy={pending}>
      <a className={foundationClasses.skipLink} href="#noi-dung-trinh-soan">
        Chuyển đến nội dung chính
      </a>
      <header
        className={[
          "flex min-h-[66px] shrink-0 flex-wrap items-center gap-[12px] border-b border-solid border-[color:var(--border)] bg-[var(--surface)] px-[24px] py-[12px]",
          "[@media(max-width:820px)]:gap-[8px] [@media(max-width:820px)]:px-[14px] [@media(max-width:820px)]:py-[8px]",
          themeTransition,
        ].join(" ")}
      >
        <Link className={`${textButton} shrink-0`} href={testUrl(version.test.id)}>
          <AdminIcon name="back" />
          Chi tiết đề
        </Link>
        <span aria-hidden="true" className="h-[24px] w-px bg-[var(--border)] [@media(max-width:820px)]:hidden" />
        <h1
          title={version.test.title}
          className="min-w-0 flex-1 truncate text-[17px]! font-[600]! tracking-[-0.3px]! text-[color:var(--text)]! [@media(max-width:820px)]:text-[15px]!"
        >
          {version.test.title}
        </h1>
        <div className="flex flex-wrap items-center gap-[8px] [@media(max-width:720px)]:order-last [@media(max-width:720px)]:w-full">
          <SkillBadge type={version.test.type} />
          <Badge>Phiên bản {version.version_number}</Badge>
          <StatusBadge status={version.status} />
        </div>
        <span
          role="status"
          className="inline-flex items-center gap-[5px] text-[11px] text-[color:var(--text-muted)] [@media(max-width:1160px)]:sr-only"
        >
          <AdminIcon name={dirty ? "edit" : "check"} width="15" height="15" className="text-[color:var(--primary)]" />
          {pending ? "Đang xử lý…" : dirty ? "Có thay đổi chưa lưu" : "Nội dung đã lưu"}
        </span>
        <span
          className={`grid size-[36px] shrink-0 place-items-center rounded-full bg-[var(--primary)] text-[color:var(--on-primary)] [@media(max-width:820px)]:hidden ${themeTransition}`}
          title={user.profile.display_name ?? user.email ?? "Admin"}
        >
          <AdminIcon name="user" />
        </span>
        <FoundationThemeToggle />
      </header>

      <div
        className={[
          "flex shrink-0 flex-wrap items-center justify-between gap-[8px] border-b border-solid border-[color:var(--border)] px-[20px] py-[8px]",
          "[@media(max-width:820px)]:px-[12px] [@media(max-width:820px)]:py-[6px]",
        ].join(" ")}
      >
        <nav
          aria-label="Trình soạn phiên bản"
          className="flex min-w-0 max-w-full items-center gap-[4px] overflow-x-auto p-[4px] [scrollbar-width:thin]"
        >
          {tabs.map(({ value, label, icon }) => (
            <button
              type="button"
              key={value}
              disabled={pending}
              aria-pressed={tab === value}
              className={`${tabButton} whitespace-nowrap focus-visible:outline-offset-0! [@media(max-width:820px)]:px-[8px] [@media(max-width:820px)]:text-[11px]!`}
              onClick={() => changeTab(value)}
            >
              <AdminIcon name={icon} />
              {label}
              {value === "validation" && report && (
                <ReportBadge tone={report.valid ? "valid" : "error"}>
                  {report.errors.length} lỗi · {report.warnings.length} cảnh báo
                </ReportBadge>
              )}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-[8px] [@media(max-width:560px)]:gap-[6px] [@media(max-width:560px)]:[&>*]:gap-[4px] [@media(max-width:560px)]:[&>*]:px-[7px] [@media(max-width:560px)]:[&>*]:text-[11px]!">
          <Link className={smallSecondary} href={versionUrl(version.id) + "/preview"}>
            <AdminIcon name="eye" />
            Xem trước
          </Link>
          {!readOnly && tab !== "validation" && (
            <button className={smallSecondary} type="submit" form="admin-editor-form" disabled={pending}>
              <AdminIcon name="save" />
              Lưu thay đổi
            </button>
          )}
          {!readOnly && (
            <button
              className={smallPrimary}
              type="button"
              disabled={pending || dirty}
              title={dirty ? "Lưu nội dung trước khi xuất bản" : undefined}
              onClick={() => void validate(true)}
            >
              <AdminIcon name="publish" />
              Xuất bản
            </button>
          )}
        </div>
      </div>

      {(readOnly || message || error || version.test.status === "HIDDEN") && (
        <div className="grid max-h-[min(25dvh,180px)] shrink-0 gap-[6px] overflow-y-auto px-[20px] py-[8px] [&_[data-admin-alert]]:my-0 [&_[data-admin-alert]]:py-[8px] [&_[data-admin-alert]]:text-[12px] [@media(max-width:560px)]:px-[12px]">
          {readOnly && (
            <Alert>Phiên bản hoặc đề đã khóa chỉnh sửa. Bạn vẫn có thể xem nội dung, đáp án, cấu hình và preview.</Alert>
          )}
          {version.test.status === "HIDDEN" && <Alert>Đề đang ẩn. Xuất bản phiên bản không tự hiện lại đề.</Alert>}
          {message && (
            <div
              role="status"
              className="flex items-center gap-[8px] rounded-[8px] border border-solid border-[color:var(--secondary)] bg-[var(--surface-hover)] px-[14px] py-[4px] text-[12px] text-[color:var(--on-secondary)]"
            >
              <AdminIcon name="check" />
              {message}
              <button
                className={`${iconButton} ml-auto`}
                type="button"
                onClick={() => setMessage(null)}
                aria-label="Đóng thông báo"
              >
                <AdminIcon name="close" />
              </button>
            </div>
          )}
          {error && <Alert danger>{error}</Alert>}
        </div>
      )}

      <main id="noi-dung-trinh-soan" tabIndex={-1} className="flex min-h-0 min-w-0 flex-1 flex-col">
        {tab === "content" ? (
          <>
            <div
              className={[
                "flex shrink-0 flex-wrap items-center justify-between gap-[12px] border-b border-solid border-[color:var(--border)] px-[20px] py-[8px]",
                "text-[11px] text-[color:var(--text-muted)] [@media(max-width:820px)]:gap-[8px] [@media(max-width:820px)]:px-[14px]",
              ].join(" ")}
            >
              <button
                className={`${smallSecondary} [@media(width>820px)]:hidden`}
                type="button"
                disabled={pending}
                aria-haspopup="dialog"
                aria-controls="workspace-tree"
                aria-expanded={treeOpen}
                onClick={() => setTreeOpen(true)}
              >
                <AdminIcon name="menu" />
                Cấu trúc đề
              </button>
              <span className="inline-flex items-center gap-[6px]">
                <AdminIcon name={reading ? "book" : "headphones"} />
                {version.sections.length} {reading ? "passage" : "section"}
              </span>
              <span>
                {allQuestions.length} mục câu hỏi · {totalMarks} điểm tối đa
              </span>
              {section && (
                <button
                  className={`${textButton} [@media(width>1160px)]:hidden`}
                  type="button"
                  aria-pressed={showReference}
                  onClick={() => setShowPassage(!showPassage)}
                >
                  <AdminIcon name="book" />
                  {showReference ? "Đóng nội dung tham chiếu" : "Nội dung tham chiếu"}
                </button>
              )}
            </div>

            <div
              className={[
                "grid min-h-0 flex-1 grid-cols-1 grid-rows-1 overflow-hidden",
                "[@media(width>820px)_and_(max-width:1160px)]:grid-cols-[232px_minmax(0,1fr)]",
                "[@media(width>1160px)_and_(width<1800px)]:grid-cols-[232px_minmax(0,1fr)_minmax(360px,410px)]",
                "[@media(min-width:1800px)]:grid-cols-[260px_minmax(0,1fr)_470px]",
              ].join(" ")}
              inert={pending}
            >
              <aside
                aria-label="Cấu trúc nội dung"
                className={`${scrollPane} border-r border-solid border-[color:var(--border)] bg-[var(--surface)] px-[14px] py-[18px] [@media(max-width:820px)]:hidden ${themeTransition}`}
              >
                {tree}
              </aside>
              <dialog
                ref={treeDialog}
                id="workspace-tree"
                aria-label="Cấu trúc nội dung"
                className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(320px,calc(100%_-_24px))] max-w-none overflow-y-auto overscroll-contain border-0 bg-[var(--surface)] p-[16px] text-[color:var(--text)] backdrop:bg-[color:color-mix(in_srgb,var(--text)_35%,transparent)]"
                onCancel={(event) => {
                  event.preventDefault();
                  setTreeOpen(false);
                }}
                onClick={(event) => {
                  if (event.target !== event.currentTarget) return;
                  const bounds = event.currentTarget.getBoundingClientRect();
                  if (event.clientX > bounds.right || event.clientX < bounds.left) setTreeOpen(false);
                }}
              >
                <button
                  className={`${iconButton} mb-[8px] ml-auto`}
                  type="button"
                  aria-label="Đóng cấu trúc đề"
                  onClick={() => setTreeOpen(false)}
                >
                  <AdminIcon name="close" />
                </button>
                {treeOpen && tree}
              </dialog>

              <ReferencePane
                version={version}
                section={section}
                readOnly={readOnly}
                showReference={showReference}
                onSelect={select}
              />

              <section
                aria-label="Form soạn nội dung"
                className={[
                  scrollPane,
                  "bg-[var(--surface)]",
                  themeTransition,
                  showReference ? "[@media(max-width:1160px)]:hidden" : "",
                ].join(" ")}
              >
                {cursor.kind === "section" ? (
                  !readOnly || section ? (
                    <SectionForm
                      key={editorKey}
                      section={section}
                      skill={version.test.type}
                      readOnly={readOnly}
                      siblingCount={version.sections.length}
                      onSave={saveNode}
                    />
                  ) : (
                    <Empty title="Chọn nội dung để xem" />
                  )
                ) : cursor.kind === "group" && section ? (
                  <GroupForm
                    key={editorKey}
                    group={group}
                    readOnly={readOnly}
                    siblingCount={section.question_groups.length}
                    onSave={saveNode}
                  />
                ) : cursor.kind === "question" && group ? (
                  <QuestionForm
                    key={editorKey}
                    question={question}
                    group={group}
                    readOnly={readOnly}
                    siblingCount={group.questions.length}
                    onSave={saveNode}
                    onSaveKey={async (payload) => {
                      await mutate("/api/admin/questions/" + question!.id + "/answer-key", "PUT", payload);
                      await saved();
                    }}
                  />
                ) : (
                  <Empty title="Chọn nhóm câu hỏi" description="Chọn nhóm trong cây nội dung để tiếp tục soạn." />
                )}

                {!readOnly && selectedNode && (
                  <div className="border-t border-solid border-[color:var(--border)] px-[22px] pt-[10px] pb-[22px]">
                    <button
                      className="inline-flex min-h-[36px] items-center gap-[6px] rounded-[6px] px-[8px] text-[12px]! font-[600]! text-[color:var(--danger)] hover:bg-[var(--danger-surface)]"
                      type="button"
                      disabled={busy}
                      onClick={() => confirmLeave(() => setDeleting(cursor))}
                    >
                      <AdminIcon name="trash" />
                      Xóa {kindLabel}
                    </button>
                  </div>
                )}
              </section>
            </div>
          </>
        ) : (
          <div
            className={`${scrollPane} flex-1 p-[28px] [@media(max-width:820px)_and_(width>560px)]:p-[20px] [@media(max-width:560px)]:p-[16px]`}
          >
            {tab === "settings" ? (
              <div inert={pending}>
                <SettingsForm
                  key={"settings" + revision}
                  version={version}
                  readOnly={readOnly}
                  onSave={async (payload) => {
                    await mutate(url, "PATCH", payload);
                    await saved();
                  }}
                />
              </div>
            ) : (
              <ValidationPanel
                report={report}
                version={version}
                busy={busy}
                readOnly={readOnly}
                onValidate={() => void validate()}
                onPublish={() => void validate(true)}
                onLocate={locate}
              />
            )}
          </div>
        )}
      </main>
      {deleting && (
        <ConfirmModal
          title={"Xóa " + kindLabel}
          label={"Xóa " + kindLabel}
          danger
          description={
            deleting.kind === "section"
              ? "Passage/section này cùng tất cả nhóm, câu hỏi và đáp án bên trong sẽ bị xóa. Thứ tự các section sau sẽ được cập nhật."
              : deleting.kind === "group"
                ? "Nhóm này cùng các câu hỏi và đáp án bên trong sẽ bị xóa."
                : "Câu hỏi và đáp án của câu sẽ bị xóa. Số tự động của các câu sau có thể thay đổi."
          }
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            const path =
              deleting.kind === "section"
                ? "/api/admin/sections/"
                : deleting.kind === "group"
                  ? "/api/admin/question-groups/"
                  : "/api/admin/questions/";
            await mutate(path + deleting.id, "DELETE");
            setCursor(
              deleting.kind === "section"
                ? { kind: "section" }
                : { kind: "section", id: deleting.sectionId, sectionId: deleting.sectionId },
            );
            await saved();
          }}
        />
      )}
      {publish && (
        <ConfirmModal
          title="Xuất bản phiên bản"
          label="Xuất bản"
          onClose={() => setPublish(false)}
          description={
            "Xuất bản Phiên bản " +
            version.version_number +
            " của “" +
            version.test.title +
            "”. Nội dung và cấu hình sẽ khóa; phiên bản hiện hành trước đó chuyển sang lưu trữ. Lượt làm và kết quả cũ được giữ nguyên." +
            (report?.warnings.length ? " Còn " + report.warnings.length + " cảnh báo không chặn xuất bản." : "") +
            (version.test.status === "HIDDEN" ? " Đề sẽ tiếp tục được ẩn." : "")
          }
          onConfirm={async () => {
            try {
              await mutate(url + "/publish", "POST");
              setMessage("Đã xuất bản phiên bản. Nội dung và cấu hình hiện chỉ đọc.");
              setRevision((value) => value + 1);
              await resource.refresh();
            } catch (err) {
              if (
                err instanceof AdminApiError &&
                err.code === "VALIDATION_FAILED" &&
                err.details &&
                typeof err.details === "object" &&
                "errors" in err.details
              ) {
                setReport(err.details as ValidationReport);
                setTab("validation");
                setPublish(false);
                setError(adminError(err));
              }
              throw err;
            }
          }}
        />
      )}
    </div>
  );
}

type NavigationProps = {
  version: VersionEditor;
  section?: AdminSection;
  readOnly: boolean;
  onSelect: (cursor: Cursor) => void;
};

const treeButton = [
  "flex min-h-[34px] w-full items-center gap-[6px] rounded-[6px] px-[6px] py-[8px] text-left text-[11px]! leading-[1.5]!",
  "hover:bg-[var(--surface-hover)] aria-pressed:bg-[var(--secondary)] aria-pressed:text-[color:var(--on-secondary)]",
  "focus-visible:outline-offset-0!",
  themeTransition,
].join(" ");
const treeAddButton = `${treeButton} font-[600]! text-[color:var(--primary)]`;

function ContentTree({
  version,
  cursor,
  section,
  group,
  busy,
  readOnly,
  onSelect,
}: NavigationProps & {
  cursor: Cursor;
  group?: AdminGroup;
  busy: boolean;
}) {
  const sectionLabel = version.test.type === "READING" ? "Passage" : "Section";

  return (
    <div className="grid grid-cols-1 gap-[12px]">
      <div className="mb-[6px] flex flex-wrap items-center justify-between gap-[6px]">
        <h2 className="text-[13px]! font-[600]!">Cấu trúc đề</h2>
        {!readOnly && (
          <button
            className={`${smallSecondary} gap-[4px]! px-[7px]! text-[11px]!`}
            type="button"
            disabled={busy}
            onClick={() => onSelect({ kind: "section" })}
          >
            <AdminIcon name="plus" width="15" height="15" />
            {sectionLabel}
          </button>
        )}
      </div>
      {!version.sections.length && <p className={muted}>Chưa có section. Thêm nội dung đầu tiên để bắt đầu.</p>}

      {version.sections.map((node) => {
        const active = section?.id === node.id;
        return (
          <div
            key={node.id}
            className={`min-w-0 rounded-[9px] border border-solid border-[color:var(--border)] bg-[var(--background)] ${themeTransition}`}
          >
            <button
              className={[
                "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-[6px] rounded-[8px] bg-[var(--surface)] p-[12px] text-left text-[12px]!",
                "hover:bg-[var(--surface-hover)] aria-expanded:bg-[var(--secondary)] aria-expanded:text-[color:var(--on-secondary)]",
                themeTransition,
              ].join(" ")}
              type="button"
              disabled={busy}
              aria-expanded={active}
              onClick={() => onSelect({ kind: "section", id: node.id, sectionId: node.id })}
            >
              <strong>
                {sectionLabel} {node.order_no}
              </strong>
              <span className="rounded-[5px] bg-[var(--surface-hover)] px-[6px] py-[3px] text-[10px] text-[color:var(--text)]">
                {node.numbers ? numberLabel(node.numbers) : "Chưa có câu"}
              </span>
              <small className="col-span-full truncate text-[11px]">{node.title || "Chưa có tiêu đề"}</small>
            </button>

            {active && (
              <div className="grid grid-cols-1 gap-[4px] px-[8px] py-[6px]">
                {node.question_groups.map((item) => {
                  const open = group?.id === item.id || (!group && cursor.kind === "section");
                  return (
                    <div key={item.id}>
                      <button
                        className={treeButton}
                        type="button"
                        disabled={busy}
                        aria-pressed={group?.id === item.id && cursor.kind === "group"}
                        aria-expanded={open}
                        onClick={() => onSelect({ kind: "group", id: item.id, sectionId: node.id, groupId: item.id })}
                      >
                        <AdminIcon name="questions" width="14" height="14" />
                        <span>Nhóm {item.order_no}</span>
                        <small className="ml-auto text-[10px]">
                          {numberLabel(item.questions.flatMap((q) => q.numbers))}
                        </small>
                      </button>
                      {open && (
                        <div className="ml-[8px] grid grid-cols-1 gap-[3px] border-l border-solid border-[color:var(--border)] pl-[6px]">
                          {item.questions.map((q) => {
                            const selected = cursor.kind === "question" && cursor.id === q.id;
                            return (
                              <button
                                key={q.id}
                                className={`${treeButton} justify-between`}
                                type="button"
                                aria-pressed={selected}
                                disabled={busy}
                                onClick={() =>
                                  onSelect({ kind: "question", id: q.id, sectionId: node.id, groupId: item.id })
                                }
                              >
                                <span>Câu {numberLabel(q.numbers)}</span>
                                <span
                                  className={`text-right text-[10px] ${q.answer_key ? "text-[color:var(--primary)]" : "text-[color:var(--danger)]"}`}
                                >
                                  {q.answer_key ? "Có đáp án" : "Thiếu đáp án"}
                                </span>
                              </button>
                            );
                          })}
                          {!readOnly && (
                            <button
                              className={treeAddButton}
                              type="button"
                              disabled={busy}
                              onClick={() => onSelect({ kind: "question", sectionId: node.id, groupId: item.id })}
                            >
                              <AdminIcon name="plus" width="15" height="15" />
                              Thêm câu hỏi
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {!readOnly && (
                  <button
                    className={treeAddButton}
                    type="button"
                    disabled={busy}
                    onClick={() => onSelect({ kind: "group", sectionId: node.id })}
                  >
                    <AdminIcon name="plus" width="15" height="15" />
                    Thêm nhóm câu hỏi
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ReferencePane({
  version,
  section,
  readOnly,
  showReference,
  onSelect,
}: NavigationProps & { showReference: boolean }) {
  const reading = version.test.type === "READING";
  return (
    <section
      aria-label="Nội dung tham chiếu"
      tabIndex={0}
      className={[
        scrollPane,
        "border-r border-solid border-[color:var(--border)] bg-[var(--surface)] p-[28px] leading-[1.8] [overflow-wrap:anywhere] focus-visible:outline-offset-[-3px]!",
        "[@media(min-width:1800px)]:px-[48px] [@media(min-width:1800px)]:py-[36px] [@media(max-width:820px)]:p-[20px]",
        showReference ? "" : "[@media(max-width:1160px)]:hidden",
        themeTransition,
      ].join(" ")}
    >
      {section ? (
        <>
          <div className="mb-[16px] flex flex-wrap items-center justify-between gap-[10px]">
            <span className="text-[11px] font-[600] tracking-[0.5px] text-[color:var(--primary)]">
              {reading ? "Passage " : "Section "}
              {section.order_no} · Nội dung đã lưu
            </span>
            <button
              className={textButton}
              type="button"
              onClick={() => onSelect({ kind: "section", id: section.id, sectionId: section.id })}
            >
              <AdminIcon name="edit" />
              {readOnly ? "Thông tin section" : "Sửa nội dung"}
            </button>
          </div>
          <h2 className={`text-[24px]! leading-[1.5]! font-[600]! ${section.title ? "" : "[font-family:var(--serif)]"}`}>
            {section.title || (reading ? "Reading Passage " : "Listening Section ") + section.order_no}
          </h2>
          <div className="mt-[12px] mb-[24px] text-[color:var(--text-muted)]">
            <Markdown workspace text={section.instruction} />
          </div>
          {reading ? (
            section.content ? (
              <Markdown workspace text={section.content} passage />
            ) : (
              <Alert>Passage chưa có nội dung. Chọn Sửa nội dung để bổ sung.</Alert>
            )
          ) : section.audio ? (
            <MediaAudio key={section.audio.url} url={section.audio.url} />
          ) : (
            <Alert>
              {section.audio_object_key
                ? "Chưa có URL audio khả dụng. Kiểm tra cấu hình storage."
                : "Section chưa gắn audio."}
            </Alert>
          )}
          <div className="mt-[28px] grid grid-cols-1 gap-[10px] border-t border-solid border-[color:var(--border)] pt-[22px]">
            <h3>Nhóm câu hỏi trong section</h3>
            {section.question_groups.map((item) => (
              <button
                className={[
                  "grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-[10px] gap-y-[5px] rounded-[8px] border border-solid border-[color:var(--border)]",
                  "bg-[var(--background)] p-[14px] text-left text-[12px]! hover:border-[color:var(--brand-accent)] hover:bg-[var(--surface-hover)]",
                  themeTransition,
                ].join(" ")}
                type="button"
                key={item.id}
                onClick={() => onSelect({ kind: "group", id: item.id, sectionId: section.id, groupId: item.id })}
              >
                <strong>Nhóm {item.order_no}</strong>
                <span>{numberLabel(item.questions.flatMap((q) => q.numbers))}</span>
                <AdminIcon name="chevron" width="16" height="16" />
                <small className="col-span-full truncate text-[11px] text-[color:var(--text-muted)]">
                  {item.instruction}
                </small>
              </button>
            ))}
          </div>
        </>
      ) : (
        <Empty
          title={version.sections.length ? "Thêm nội dung mới" : "Bắt đầu biên soạn đề"}
          description="Cấu trúc gồm section, nhóm câu hỏi và câu hỏi. Nội dung nháp có thể được hoàn thiện dần."
        />
      )}
    </section>
  );
}
