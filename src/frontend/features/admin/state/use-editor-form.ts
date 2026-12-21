"use client";

import { useState, type FormEvent } from "react";
import { adminError } from "../client-api";
import { useDraftGuard } from "./admin-context";

export type SaveIntent = "next" | "answer";
export type SaveNode = (payload: Record<string, unknown>, intent?: SaveIntent) => Promise<void>;

export function saveIntent(event: FormEvent<HTMLFormElement>): SaveIntent | undefined {
  const button = (event.nativeEvent as SubmitEvent).submitter;
  if (!(button instanceof HTMLButtonElement)) return;
  return button.value === "next" || button.value === "answer" ? button.value : undefined;
}

// Each editor is mounted with a fresh baseline after a successful server refresh.
export function useEditorForm(value: unknown) {
  const [baseline] = useState(() => JSON.stringify(value));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(value) !== baseline;
  useDraftGuard(dirty);

  async function save(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(adminError(err));
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, dirty, save };
}
