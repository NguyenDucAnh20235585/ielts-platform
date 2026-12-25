"use client";

import { useEffect, useRef } from "react";
import type { AdminWorkspace } from "../state/use-admin-workspace";
import { AdminIcon } from "./admin-icons";
import { smallPrimary, smallSecondary } from "./admin-styles";
import { iconButton } from "./workspace-ui";

export function EditorActions({ editor }: { editor: AdminWorkspace }) {
  const { busy, readOnly, dirty, previous, next, target, tab, selection } = editor;
  const content = tab === "content";
  const creating = content && !target.id;
  const newQuestion = creating && target.kind === "question";
  const continuing = newQuestion || (content && !!next && dirty);
  const saveButton = useRef<HTMLButtonElement>(null);
  const continueButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((!event.ctrlKey && !event.metaKey) || event.altKey || event.shiftKey || event.isComposing) return;
      if (document.querySelector("dialog[open]")) return;
      const save = event.key.toLowerCase() === "s";
      if (!save && event.key !== "Enter") return;
      const button = save ? saveButton.current : continueButton.current ?? saveButton.current;
      if (!button || !button.getClientRects().length) return;
      event.preventDefault();
      if (!event.repeat) button.click();
    }
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  return (
    <div className="@container flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-solid border-[color:var(--border)] bg-[var(--surface)] px-3 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] sm:px-5">
      {content && !readOnly && !creating && (
        <button
          className={`${iconButton} mr-auto enabled:hover:bg-[var(--danger-surface)]! enabled:hover:text-[color:var(--danger)]!`}
          type="button"
          disabled={busy}
          title={`Xóa ${selection.noun}`}
          aria-label={`Xóa ${selection.noun}`}
          onClick={editor.requestDelete}
        >
          <AdminIcon name="trash" width="17" height="17" />
        </button>
      )}
      {content && previous && (
        <button
          className={smallSecondary}
          type="button"
          aria-label="Câu trước"
          title="Câu trước"
          disabled={busy}
          onClick={() => editor.select(previous)}
        >
          <AdminIcon name="back" width="16" height="16" />
        </button>
      )}
      {!readOnly && (
        <button
          ref={saveButton}
          type="submit"
          form="admin-editor-form"
          className={continuing ? smallSecondary : smallPrimary}
          disabled={busy || (!dirty && !creating)}
          aria-keyshortcuts={content && (newQuestion || next) ? "Control+s Meta+s" : "Control+s Meta+s Control+Enter Meta+Enter"}
          title="Lưu tại đây (Ctrl/⌘ + S)"
          onMouseDown={(event) => {
            if (event.button === 0 && event.currentTarget.form?.contains(document.activeElement)) event.preventDefault();
          }}
        >
          <AdminIcon name="save" width="16" height="16" className="max-sm:hidden" />
          {creating ? "Tạo" : content ? "Lưu" : "Lưu cấu hình"}
          <kbd className="hidden font-sans text-[11px] font-normal @min-[440px]:inline" aria-hidden="true">Ctrl S</kbd>
        </button>
      )}
      {content && (newQuestion || next) && (
        <button
          ref={continueButton}
          type={continuing ? "submit" : "button"}
          form="admin-editor-form"
          value={newQuestion ? "answer" : "next"}
          className={continuing ? smallPrimary : smallSecondary}
          disabled={busy}
          onClick={!continuing && next ? () => editor.select(next) : undefined}
          aria-keyshortcuts="Control+Enter Meta+Enter"
          title="Tiếp tục (Ctrl/⌘ + Enter)"
        >
          {newQuestion ? "Tạo và nhập đáp án" : dirty ? "Lưu và tiếp" : "Câu sau"}
          <kbd className="hidden font-sans text-[11px] font-normal @min-[440px]:inline" aria-hidden="true">Ctrl ↵</kbd>
          <AdminIcon name="arrow" width="16" height="16" />
        </button>
      )}
    </div>
  );
}
