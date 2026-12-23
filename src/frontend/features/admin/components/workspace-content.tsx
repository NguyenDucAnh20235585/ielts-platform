"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PanelDivider } from "@/frontend/features/student/components/workspace/workspace-display";
import type { AdminWorkspace } from "../state/use-admin-workspace";
import type { EditorTarget } from "../state/workspace-navigation";
import { AdminIcon } from "./admin-icons";
import { sideDrawer } from "./admin-styles";
import { Empty } from "./admin-ui";
import { GroupForm, SectionForm } from "./content-forms";
import { EditorActions } from "./editor-actions";
import { QuestionForm } from "./question-form";
import { WorkspaceNavigator } from "./workspace-navigator";
import { WorkspaceReference } from "./workspace-reference";
import { scrollPane, textButton } from "./workspace-ui";

export function WorkspaceContent({ editor }: { editor: AdminWorkspace }) {
  const { target, selection, readOnly, busy } = editor;
  const { section, group } = selection;
  const drawer = useRef<HTMLDialogElement>(null);
  const formPane = useRef<HTMLDivElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [ratio, setRatio] = useState(50);
  const [referenceHidden, setReferenceHidden] = useState(false);
  const [mobileReference, setMobileReference] = useState(false);
  const [navigationHidden, setNavigationHidden] = useState(false);
  const hasReference = !!section && (target.kind !== "section" || editor.version.test.type === "READING");
  const split = hasReference && !referenceHidden;
  const addTarget: EditorTarget | undefined = section && target.id
    ? group
      ? { kind: "question", sectionId: section.id, groupId: group.id }
      : { kind: "group", sectionId: section.id }
    : undefined;

  useEffect(() => {
    if (!drawerOpen) return;
    const dialog = drawer.current;
    dialog?.showModal();
    dialog?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
    const desktop = window.matchMedia("(min-width: 80rem)");
    const closeDrawer = () => dialog?.close();
    desktop.addEventListener("change", closeDrawer);
    return () => desktop.removeEventListener("change", closeDrawer);
  }, [drawerOpen]);

  useEffect(() => {
    const container = formPane.current;
    if (!container) return;
    container.scrollTop = 0;
    if (readOnly || target.kind !== "question" || !window.matchMedia("(pointer: fine)").matches) return;
    const input = container.querySelector<HTMLElement>("[data-editor-focus]");
    input?.focus({ preventScroll: true });
    input?.scrollIntoView({ block: "nearest" });
  }, [target.kind, target.id, editor.pane, readOnly]);

  function select(node: EditorTarget) {
    drawer.current?.close();
    setMobileReference(false);
    editor.select(node);
  }

  const navigation = {
    editor,
    onSelect: select,
    onAnswerIssue: () => {
      drawer.current?.close();
      setMobileReference(false);
      editor.goToAnswerIssue();
    },
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1">
      <aside
        aria-label="Cấu trúc nội dung"
        inert={busy}
        className={`hidden w-[248px] shrink-0 border-r border-solid border-[color:var(--border)] bg-[var(--surface)] ${navigationHidden ? "" : "xl:block"}`}
      >
        <WorkspaceNavigator {...navigation} />
      </aside>
      <dialog
        ref={drawer}
        id="workspace-tree"
        onClose={() => setDrawerOpen(false)}
        aria-label="Cấu trúc đề"
        className={`${sideDrawer} p-0`}
        onClick={(event) => {
          if (event.target === event.currentTarget && event.clientX > event.currentTarget.getBoundingClientRect().right) {
            event.currentTarget.close();
          }
        }}
      >
        {drawerOpen && <WorkspaceNavigator {...navigation} onClose={() => drawer.current?.close()} />}
      </dialog>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex min-h-11 shrink-0 items-center gap-3 border-b border-solid border-[color:var(--border)] px-3 sm:px-5">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-controls="workspace-tree"
            className={`${textButton} xl:hidden!`}
            disabled={busy}
            onClick={() => setDrawerOpen(true)}
          >
            <AdminIcon name="menu" /><span className="max-[420px]:sr-only">Cấu trúc đề</span>
          </button>
          <button
            type="button"
            aria-expanded={!navigationHidden}
            title={navigationHidden ? "Hiện cấu trúc đề" : "Ẩn cấu trúc đề"}
            aria-label="Cấu trúc đề"
            className={`${textButton} hidden! xl:inline-flex!`}
            onClick={() => setNavigationHidden(!navigationHidden)}
          >
            <AdminIcon name="menu" />
          </button>
          <h2 className="flex min-w-0 flex-1 items-center gap-2 text-[13px] font-semibold" aria-live="polite">
            {target.kind !== "section" && section && (
              <span className="hidden font-normal text-[color:var(--text-muted)] sm:inline">
                {selection.unit} {section.order_no} /
              </span>
            )}
            {target.kind === "question" && group && (
              <span className="hidden font-normal text-[color:var(--text-muted)] sm:inline">Nhóm {group.order_no} /</span>
            )}
            <span className="truncate">{selection.title}</span>
          </h2>
          {addTarget && !readOnly && (
            <button
              type="button"
              className={textButton}
              disabled={busy}
              title={group ? "Thêm câu vào nhóm này" : "Thêm nhóm câu hỏi"}
              onClick={() => select(addTarget)}
            >
              <AdminIcon name="plus" width="16" height="16" />
              <span className="max-sm:sr-only">{group ? "Thêm câu" : "Thêm nhóm"}</span>
            </button>
          )}
          {hasReference && (
            <>
              <button type="button" className={`${textButton} md:hidden!`} aria-pressed={mobileReference} onClick={() => setMobileReference(!mobileReference)}>
                {mobileReference ? "Trở lại" : "Tham chiếu"}
              </button>
              <button type="button" className={`${textButton} hidden! md:inline-flex!`} aria-pressed={split} onClick={() => setReferenceHidden(!referenceHidden)}>
                <AdminIcon name={split ? "hide" : "eye"} width="16" height="16" />
                {split ? "Ẩn tham chiếu" : "Hiện tham chiếu"}
              </button>
            </>
          )}
        </div>

        <div
          className={[
            "grid min-h-0 flex-1 grid-cols-1 grid-rows-1 overflow-hidden",
            split ? "md:grid-cols-[minmax(0,var(--ref-width))_auto_minmax(min(360px,50%),var(--form-width))]" : "",
          ].join(" ")}
          style={{ "--ref-width": `${ratio}fr`, "--form-width": `${100 - ratio}fr` } as CSSProperties}
        >
          {hasReference && section && (
            <div inert={busy} className={`min-h-0 min-w-0 ${mobileReference ? "" : "max-md:hidden"} ${split ? "" : "md:hidden"}`}>
              <WorkspaceReference key={section.id} section={section} editor={editor} onSelect={select} />
            </div>
          )}
          {split && <PanelDivider ratio={ratio} onChange={(value) => setRatio(Math.max(30, Math.min(70, Math.round(value))))} />}
          <section
            aria-label="Trình soạn nội dung"
            className={`flex min-h-0 min-w-0 flex-col bg-[var(--surface)] ${hasReference && mobileReference ? "max-md:hidden" : ""}`}
          >
            <div ref={formPane} className={`${scrollPane} flex-1 scroll-pt-14 scroll-pb-3`} inert={busy}>
              <ContentForm key={editor.revision} editor={editor} />
            </div>
            {(!readOnly || editor.previous || editor.next) && <EditorActions editor={editor} />}
          </section>
        </div>
      </div>
    </div>
  );
}

function ContentForm({ editor }: { editor: AdminWorkspace }) {
  const { version, target, selection: { section, group, question }, readOnly, saveContent } = editor;
  if (target.kind === "section") {
    if (readOnly && !section) return <Empty title="Chưa có nội dung" />;
    return (
      <SectionForm
        section={section}
        skill={version.test.type}
        readOnly={readOnly}
        siblingCount={version.sections.length}
        onSave={saveContent}
      />
    );
  }
  if (target.kind === "group" && section) {
    return <GroupForm group={group} readOnly={readOnly} siblingCount={section.question_groups.length} onSave={saveContent} />;
  }
  if (!group) return <Empty title="Chọn nhóm câu hỏi" />;
  return (
    <QuestionForm
      question={question}
      group={group}
      readOnly={readOnly}
      pane={editor.pane}
      onChangePane={editor.changePane}
      onSave={saveContent}
    />
  );
}
