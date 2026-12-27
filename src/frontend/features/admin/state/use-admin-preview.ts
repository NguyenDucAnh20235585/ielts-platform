"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { answeredSlots } from "@/frontend/features/student/format";
import type { Answers, AnswerValue, Mode, StudentQuestion, StudentSection } from "@/frontend/features/student/types";
import { useAdminResource, versionApiUrl } from "../client-api";
import { versionUrl, type StudentContent, type VersionEditor } from "../client-types";
import { useQuestionPosition } from "./use-question-position";
import { initialTarget } from "./workspace-navigation";

type Cursor = { sectionId: string; questionId: string | null };

function countAnswers(questions: StudentQuestion[], answers: Answers) {
  return questions.reduce((sum, question) => sum + answeredSlots(question, answers[question.id]), 0);
}

export function useAdminPreview(version: VersionEditor, initialQuestionId: string | null) {
  const modes = (["MOCK", "PRACTICE"] as const).filter(
    (mode) => version.settings[mode === "MOCK" ? "mock" : "practice"].enabled,
  );
  const [chosenMode, setChosenMode] = useState<Mode | null>(null);
  const mode = chosenMode && modes.includes(chosenMode) ? chosenMode : modes[0];
  const url = versionApiUrl(version.id) + "/preview";
  const resource = useAdminResource<StudentContent>(mode ? url + "?mode=" + mode : null);
  const content = resource.data;

  // A preview is local to this version. Changing modes keeps the teacher's trial answers.
  const [answers, setAnswers] = useState<Answers>({});
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [cursor, setCursor] = useState<Cursor | null>(() => {
    const target = initialTarget(version, initialQuestionId);
    return target.kind === "question" && target.id
      ? { sectionId: target.sectionId, questionId: target.id }
      : null;
  });
  const [mobilePane, setMobilePane] = useState<"passage" | "questions">("questions");
  const questionsPane = useRef<HTMLDivElement>(null);
  const pendingScroll = useRef<"top" | "question" | "restore" | null>(cursor?.questionId ? "restore" : null);

  const sections = content?.sections ?? [];
  const section = sections.find((item) => item.id === cursor?.sectionId) ?? sections[0];
  const sectionQuestions = section?.question_groups.flatMap((group) => group.questions) ?? [];
  const sectionMarks = sectionQuestions.reduce((sum, question) => sum + question.marks, 0);
  const current = sectionQuestions.find((question) => question.id === cursor?.questionId) ?? sectionQuestions[0];
  const activeQuestion = current?.id ?? null;
  const workspaceHref = versionUrl(version.id, content ? activeQuestion : cursor?.questionId ?? initialQuestionId);
  useQuestionPosition(content ? activeQuestion : undefined);

  // A question with several printed numbers is one stop when stepping through the test.
  const entries = useMemo(() => content?.sections.flatMap((section) =>
    section.question_groups.flatMap((group) =>
      group.questions.map((question) => ({ section, question })),
    ),
  ) ?? [], [content]);
  const index = entries.findIndex(({ question }) => question.id === activeQuestion);
  const previous = entries[index - 1];
  const next = index >= 0 ? entries[index + 1] : undefined;
  const marked = entries.filter(({ question }) => flags[question.id]);
  const nextMarked = entries.slice(index + 1).find(({ question }) => flags[question.id]) ?? marked[0];
  const answered = countAnswers(entries.map(({ question }) => question), answers);

  useEffect(() => {
    const pane = questionsPane.current;
    const request = pendingScroll.current;
    if (!pane || !request) return;
    pendingScroll.current = null;
    if (request === "top") {
      pane.scrollTop = 0;
      return;
    }
    if (!activeQuestion) return;
    const card = document.getElementById("question-" + activeQuestion);
    if (!card || !pane.contains(card)) return;
    const top = card.getBoundingClientRect().top - pane.getBoundingClientRect().top;
    if (top < 0 || top + card.offsetHeight > pane.clientHeight) {
      pane.scrollTo({
        top: pane.scrollTop + top - 12,
        behavior: request === "question" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "smooth" : "instant",
      });
    }
    if (request === "question" && window.matchMedia("(pointer: fine)").matches) {
      const field = card.querySelector<HTMLInputElement>("input:checked") ??
        card.querySelector<HTMLElement>("input:enabled, select:enabled");
      field?.focus({ preventScroll: true });
    }
  }, [cursor, activeQuestion, section]);

  function goTo(target: StudentSection, question?: StudentQuestion) {
    pendingScroll.current = question ? "question" : "top";
    if (question) setMobilePane("questions");
    setCursor({ sectionId: target.id, questionId: question?.id ?? null });
  }

  function step(direction: "previous" | "next") {
    const entry = direction === "next" ? next : previous;
    if (entry) goTo(entry.section, entry.question);
  }

  function setActiveQuestion(id: string) {
    if (section && activeQuestion !== id) setCursor({ sectionId: section.id, questionId: id });
  }

  function changeMode(value: Mode) {
    if (value === mode) return;
    pendingScroll.current = "restore";
    setChosenMode(value);
  }

  function changeAnswer(id: string, value: AnswerValue) {
    setActiveQuestion(id);
    setAnswers((values) => ({ ...values, [id]: value }));
  }

  function toggleFlag(id: string) {
    setActiveQuestion(id);
    setFlags((values) => ({ ...values, [id]: !values[id] }));
  }

  function clearTrial() {
    setAnswers({});
    setFlags({});
  }

  return {
    resource, mode, modes, changeMode, listening: version.test.type === "LISTENING",
    workspaceHref, currentQuestion: current,
    sections, section, sectionQuestions, sectionMarks, sectionAnswered: countAnswers(sectionQuestions, answers),
    questionsPane, mobilePane, setMobilePane, activeQuestion, setActiveQuestion, goTo, step,
    previous, next, nextMarked, markedCount: marked.length, answered,
    trial: { answers, flags, changeAnswer, toggleFlag }, clearTrial,
  };
}

export type AdminPreview = ReturnType<typeof useAdminPreview>;
