"use client";

import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { adminError } from "../client-api";
import { useDraftGuard } from "./admin-context";

export type SaveIntent = "next" | "answer";
export type SaveNode = (payload: Record<string, unknown>, intent?: SaveIntent) => Promise<void>;

export function saveIntent(event: FormEvent<HTMLFormElement>): SaveIntent | undefined {
  const button = (event.nativeEvent as SubmitEvent).submitter;
  if (!(button instanceof HTMLButtonElement)) return;
  return button.value === "next" || button.value === "answer" ? button.value : undefined;
}

// The disabled fieldset can blur the active control while a save is pending.
function captureEditorFocus() {
  const field = document.activeElement;
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) return;
  if (field.form?.id !== "admin-editor-form") return;

  const { scrollTop, scrollLeft } = field;
  const selection = field instanceof HTMLSelectElement ? null : {
    start: field.selectionStart, end: field.selectionEnd, direction: field.selectionDirection,
  };

  return () => {
    if (!field.isConnected || (document.activeElement !== document.body && document.activeElement !== field)) return;
    field.focus({ preventScroll: true });
    if (!(field instanceof HTMLSelectElement) && selection?.start != null && selection.end != null) {
      field.setSelectionRange(selection.start, selection.end, selection.direction ?? undefined);
    }
    field.scrollTop = scrollTop;
    field.scrollLeft = scrollLeft;
  };
}

export function useEditorForm(value: unknown) {
  const snapshot = JSON.stringify(value);
  const [baseline, setBaseline] = useState(snapshot);
  const restoreFocus = useRef<(() => void) | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = snapshot !== baseline;
  useDraftGuard(dirty);

  useLayoutEffect(() => {
    if (busy) return;
    restoreFocus.current?.();
    restoreFocus.current = undefined;
  }, [busy]);

  async function save(action: () => Promise<void>) {
    if (busy) return;
    restoreFocus.current = captureEditorFocus();
    setBusy(true);
    setError(null);
    try {
      await action();
      setBaseline(snapshot);
    } catch (err) {
      setError(adminError(err));
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, dirty, save };
}
