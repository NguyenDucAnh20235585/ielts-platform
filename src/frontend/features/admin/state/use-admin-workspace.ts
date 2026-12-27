"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { adminApi, AdminApiError, adminError, body, versionApiUrl } from "../client-api";
import { isVersionReadOnly, type ValidationIssue, type ValidationReport, type VersionEditor } from "../client-types";
import { useAdmin } from "./admin-context";
import { answerKeyIssue, type AnswerKeyIssue } from "./answer-key";
import type { SaveIntent } from "./use-editor-form";
import { useQuestionPosition } from "./use-question-position";
import {
  afterDeletion, initialTarget, issuePane, issueTarget, nodePath, questionsInOrder, resolveSelection,
  type EditorTarget, type QuestionPane, type WorkspaceTab,
} from "./workspace-navigation";
import { applySavedContent, applySavedSettings, type SavedContent, type SavedSettings } from "./workspace-updates";

export type WorkspaceOptions = {
  version: VersionEditor;
  setVersion: (version: VersionEditor) => void;
  refresh: () => Promise<VersionEditor | null>;
  notify: (message: string | null) => void;
};

type WriteOptions<T> = {
  payload?: Record<string, unknown>;
  message?: string;
  apply?: (result: T) => VersionEditor | null;
};

export function useAdminWorkspace({ version, setVersion, refresh, notify }: WorkspaceOptions) {
  const url = versionApiUrl(version.id);
  const { dirty, setDirty, confirmLeave } = useAdmin();
  const questionId = useSearchParams().get("questionId");
  const [target, setTarget] = useState(() => initialTarget(version, questionId));
  const [tab, setTab] = useState<WorkspaceTab>("content");
  const [pane, setPane] = useState<QuestionPane>("content");
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [dialog, setDialog] = useState<"delete" | "publish" | null>(null);

  const readOnly = isVersionReadOnly(version);
  const selection = resolveSelection(version, target);
  useQuestionPosition(selection.question?.id ?? null);
  const questions = useMemo(() => questionsInOrder(version), [version]);
  const index = questions.findIndex(({ question }) => question.id === selection.question?.id);
  const previous = questions[index - 1]?.target;
  const next = index >= 0 ? questions[index + 1]?.target : undefined;
  const answerIssues = useMemo(() => {
    const issues = new Map<string, AnswerKeyIssue>();
    for (const { question } of questions) {
      const issue = answerKeyIssue(question);
      if (issue) issues.set(question.id, issue);
    }
    return issues;
  }, [questions]);
  const nextIssue = questions.slice(index + 1).find(({ question }) => answerIssues.has(question.id))
    ?? questions.find(({ question }) => answerIssues.has(question.id));
  const totalMarks = questions.reduce((total, entry) => total + entry.question.marks, 0);

  function openTarget(node: EditorTarget, preferredPane: QuestionPane) {
    setTab("content");
    setPane(node.kind === "question" && node.id ? preferredPane : "content");
    setTarget(node);
    setError(null);
    setRevision((value) => value + 1);
  }

  function select(node: EditorTarget, preferredPane: QuestionPane = pane) {
    if (busy) return;
    if (tab === "content" && node.id && node.kind === target.kind && node.id === target.id && preferredPane === pane) return;
    confirmLeave(() => {
      notify(null);
      openTarget(node, preferredPane);
    });
  }

  function changePane(value: QuestionPane) {
    if (busy || pane === value) return;
    // Content and rules share one form. The answer key is a separate API resource.
    if (pane === "answer" || value === "answer") {
      confirmLeave(() => openTarget(target, value));
    } else {
      setPane(value);
    }
  }

  async function validate(forPublish = false) {
    if (busy || (forPublish && (readOnly || dirty))) return;
    setBusy(true);
    setError(null);
    notify(null);
    try {
      const result = await adminApi<ValidationReport>(url + "/validate", { method: "POST" });
      setReport(result);
      if (forPublish && result.valid) setDialog("publish");
      else setTab("validation");
    } catch (err) {
      setReport(null);
      setError(adminError(err));
    } finally {
      setBusy(false);
    }
  }

  function changeTab(value: WorkspaceTab) {
    if (busy || tab === value) return;
    confirmLeave(() => {
      setTab(value);
      setError(null);
      notify(null);
      if (value === "validation" && !report) void validate();
    });
  }

  function locate(issue: ValidationIssue) {
    if (busy) return;
    if (issue.code === "NO_MODE_ENABLED") changeTab("settings");
    else if (!readOnly && issue.code === "EMPTY_SECTION" && issue.section_id) {
      select({ kind: "group", sectionId: issue.section_id });
    } else if (!readOnly && issue.code === "EMPTY_GROUP" && issue.section_id && issue.group_id) {
      select({ kind: "question", sectionId: issue.section_id, groupId: issue.group_id });
    } else {
      select(issueTarget(version, issue), issuePane(issue.code));
    }
  }

  async function write<T>(
    path: string,
    method: "POST" | "PATCH" | "PUT" | "DELETE",
    { payload, message = "Đã lưu", apply }: WriteOptions<T>,
  ) {
    if (readOnly || busy) return;
    setBusy(true);
    setError(null);
    notify(null);
    try {
      const result = await adminApi<T>(path, { method, ...(payload ? body(payload) : {}) });
      const updated = apply?.(result);
      setDirty(false);
      setReport(null);
      notify(message);
      if (updated) {
        setVersion(updated);
        return { updated, result };
      }
      const reloaded = await refresh();
      if (reloaded) return { updated: reloaded, result };
    } finally {
      setBusy(false);
    }
  }

  async function saveContent(payload: Record<string, unknown>, intent?: SaveIntent) {
    const path = nodePath(target, url);
    const answer = pane === "answer";
    const method = answer ? "PUT" : target.id ? "PATCH" : "POST";
    const saved = await write<SavedContent>(answer ? path + "/answer-key" : path, method, {
      payload,
      apply: (result) => applySavedContent(version, selection, result),
    });
    if (!saved) return;

    if (!target.id && "id" in saved.result) {
      openTarget({ ...target, id: saved.result.id }, intent === "answer" ? "answer" : pane);
      return;
    }

    // Keep the form mounted on an in-place save, including custom options and rules.
    if (!selection.question) return;
    const { question } = resolveSelection(saved.updated, target);
    const lostAnswer = selection.question.answer_key && question && !question.answer_key;
    if (lostAnswer) notify("Đã lưu. Cần nhập lại đáp án.");
    if (lostAnswer || intent === "answer") {
      openTarget(target, "answer");
    } else if (intent === "next" && question) {
      const entries = questionsInOrder(saved.updated);
      const index = entries.findIndex((entry) => entry.question.id === question.id);
      if (index >= 0 && entries[index + 1]) openTarget(entries[index + 1].target, pane);
    }
  }

  async function saveSettings(payload: Record<string, unknown>) {
    await write<SavedSettings>(url, "PATCH", {
      payload,
      apply: (result) => applySavedSettings(version, result),
    });
  }

  async function remove() {
    if (target.id && await write(nodePath(target, url), "DELETE", { message: "Đã xóa" })) {
      openTarget(afterDeletion(version, target), "content");
    }
  }

  async function publish() {
    try {
      if (await write(url + "/publish", "POST", { message: "Đã xuất bản" })) {
        setRevision((value) => value + 1);
      }
    } catch (err) {
      if (err instanceof AdminApiError && err.code === "VALIDATION_FAILED" &&
        err.details && typeof err.details === "object" && "errors" in err.details) {
        setReport(err.details as ValidationReport);
        setTab("validation");
        setDialog(null);
        setError(adminError(err));
      }
      throw err;
    }
  }

  return {
    version, target, selection, pane, tab, revision, busy, dirty, readOnly, error, report, dialog,
    previous, next, questionCount: questions.length, totalMarks, answerIssues,
    select, changePane, changeTab, validate, locate, saveContent, saveSettings, remove, publish,
    goToAnswerIssue: () => { if (nextIssue) select(nextIssue.target, "answer"); },
    requestDelete: () => { if (target.id && !busy && !readOnly) setDialog("delete"); },
    closeDialog: () => setDialog(null),
    dismissError: () => setError(null),
  };
}

export type AdminWorkspace = ReturnType<typeof useAdminWorkspace>;
