"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FoundationTheme } from "@/frontend/features/foundation/foundation-theme";
import { useStudent } from "../state/student-context";
import { useResource } from "../state/use-resource";
import {
  StudentThemeShell,
  StudentThemeStatus
} from "../components/student-theme-shell";
import { answeredSlots, isFinished } from "../format";
import type {
  Answers,
  AttemptPayload,
  ResultPayload,
  StudentQuestion,
  StudentSection
} from "../types";
import {
  reviewValue,
  type ReviewContext
} from "../components/review-model";
import { PassagePanel } from "../components/workspace/passage-panel";
import { QuestionsPanel } from "../components/workspace/questions-panel";
import { reviewVerdict } from "../components/review-model";
import {
  PanelDivider,
  useWorkspaceDisplay,
  WorkspaceSettings
} from "../components/workspace/workspace-display";
import s from "./workspace.module.css";

export function ReviewPage({ attemptId }: { attemptId: string }) {
  const { user, logout } = useStudent();

  const resultResource = useResource<ResultPayload>(
    "/api/attempts/" + encodeURIComponent(attemptId) + "/result"
  );

  const result = resultResource.data?.result;

  const contentResource = useResource<AttemptPayload>(
    result ? "/api/attempts/" + encodeURIComponent(attemptId) : null
  );

  const display = useWorkspaceDisplay();

  const [sectionId, setSectionId] = useState<string | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<string | null>(null);
  const [mobilePane, setMobilePane] =
    useState<"passage" | "questions">("questions");

  const questionsPane = useRef<HTMLDivElement>(null);
  const scrollToQuestion = useRef(false);

  const content = contentResource.data;

  const consistent = Boolean(
    result &&
    content &&
    isFinished(result.status) &&
    isFinished(content.attempt.status) &&
    result.attempt_id === attemptId &&
    content.attempt.id === attemptId &&
    content.attempt.test_id === result.test.id &&
    content.test_version.id === content.attempt.test_version_id &&
    content.test_version.test_id === result.test.id &&
    content.test_version.version_number === result.version_number &&
    content.test_version.type === result.test.type &&
    content.test_version.mode === result.mode &&
    content.sections
  );

  const sections = consistent ? (content?.sections ?? []) : [];

  const section =
    sections.find((item) => item.id === sectionId) ??
    sections[0];

  const sectionQuestions =
    section?.question_groups.flatMap((group) => group.questions) ?? [];

  const current =
    activeQuestion &&
    sectionQuestions.some((question) => question.id === activeQuestion)
      ? activeQuestion
      : sectionQuestions[0]?.id ?? null;

  const listening = result?.test.type === "LISTENING";

  // Review uses the immutable submission snapshot.
  // It never reads local draft answers or calls the save API.
  const entries = new Map(
    resultResource.data?.answers.map((entry) => [
      entry.question_id,
      entry
    ]) ?? []
  );

  const review: ReviewContext = {
    visible: result?.answers_visible ?? false,
    entries
  };

  const answers: Answers = Object.fromEntries(
    [...entries].map(([id, entry]) => [id, reviewValue(entry)])
  );

  const attempt = {
    answers,
    flags: {} as Record<string, boolean>,
    changeAnswer: () => {},
    toggleFlag: () => {}
  };

  const sectionMarks = sectionQuestions.reduce(
    (sum, question) => sum + question.marks,
    0
  );

  useEffect(() => {
    if (!scrollToQuestion.current || !current) return;

    const frame = requestAnimationFrame(() => {
      const node = document.getElementById("question-" + current);
      const pane = questionsPane.current;

      if (node && pane) {
        pane.scrollTo({
          top:
            pane.scrollTop +
            node.getBoundingClientRect().top -
            pane.getBoundingClientRect().top -
            12,
          behavior:
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "auto"
              : "smooth"
        });
      }

      scrollToQuestion.current = false;
    });

    return () => cancelAnimationFrame(frame);
  }, [current, mobilePane, sectionId]);

  function goTo(target: StudentSection, question?: StudentQuestion) {
    setSectionId(target.id);

    setActiveQuestion(
      question?.id ??
      target.question_groups[0]?.questions[0]?.id ??
      null
    );

    setMobilePane("questions");
    scrollToQuestion.current = true;
  }

  function fallback(
    title: string,
    description: string,
    retry?: () => void,
    error = false,
    loading = false
  ) {
    return (
      <StudentThemeShell user={user} onLogout={logout} centered>
        <StudentThemeStatus
          headingAs="h1"
          title={title}
          description={description}
          error={error}
          loading={loading}
          onRetry={retry}
        />

        <Link
          href={
            "/student/attempts/" +
            encodeURIComponent(attemptId) +
            "/result"
          }
          className="mt-4 inline-flex min-h-10 items-center text-[14px] font-semibold text-[color:var(--primary)]"
        >
          Về kết quả bài làm
        </Link>
      </StudentThemeShell>
    );
  }

  if (
    resultResource.loading ||
    (result && contentResource.loading)
  ) {
    return fallback(
      "Đang tải bài xem lại…",
      "Đang khôi phục nội dung đúng phiên bản đã nộp.",
      undefined,
      false,
      true
    );
  }

  if (resultResource.error) {
    return fallback(
      "Chưa thể tải kết quả",
      resultResource.error.message,
      resultResource.reload,
      true
    );
  }

  if (contentResource.error) {
    return fallback(
      "Chưa thể tải nội dung",
      contentResource.error.message,
      contentResource.reload,
      true
    );
  }

  if (!result || !consistent || !section) {
    return fallback(
      "Không thể mở bài xem lại",
      "Dữ liệu phiên bản đề hoặc bài đã nộp không khớp. " +
      "Không hiển thị nội dung để tránh xem nhầm đáp án.",
      contentResource.reload,
      true
    );
  }

  return (
    <FoundationTheme>
      <div
        className={[
          s.workspace,
          "flex h-[100dvh] min-h-0 flex-col overflow-hidden",
          "bg-[var(--background)] text-[color:var(--text)]",
          "[font-family:Segoe_UI,system-ui,Arial,sans-serif]",
          "text-[15px] leading-[1.6]",
          "[--passage-font-size:17px] [--question-font-size:15px]",
          listening ? s.listeningWorkspace : "relative"
        ].join(" ")}
        data-quiet-workspace="true"
        data-workspace-mode={listening ? "listening" : "reading"}
        data-review-mode="true"
        style={listening ? undefined : display.style}
      >
        <header className="flex min-h-[44px] min-w-0 shrink-0 items-center justify-between gap-3 border-b border-solid border-[color:var(--border)] bg-[var(--surface)] px-3 py-1 md:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Link
              href={
                "/student/attempts/" +
                encodeURIComponent(attemptId) +
                "/result"
              }
              className="inline-flex min-h-[36px] shrink-0 items-center text-[13px] font-semibold text-[color:var(--primary)] hover:underline"
            >
              ← Kết quả
            </Link>

            <div className="min-w-0 border-l border-solid border-[color:var(--border)] pl-3">
              <h1
                className="m-0 truncate text-[17px] font-semibold leading-[1.4] [@media(max-height:500px)_and_(orientation:landscape)]:text-[15px]"
                title={result.test.title}
              >
                Xem lại bài làm
              </h1>
              <p
                className="m-0 truncate text-[13px] font-normal text-[color:var(--text-muted)] [@media(max-height:500px)_and_(orientation:landscape)]:hidden"
                title={result.test.title}
              >
                {result.test.title}
              </p>
            </div>
          </div>

          {!listening && (
            <WorkspaceSettings
              preferences={display.preferences}
              onChange={display.update}
            />
          )}
        </header>

        {!result.answers_visible && (
          <p
            role="status"
            className="shrink-0 px-3 py-1 text-[13px] text-[color:var(--text-muted)]"
          >
            Đề này không công khai đáp án và lời giải.
          </p>
        )}

        <div className="min-w-0 shrink-0 border-b border-solid border-[color:var(--border)]">
          <div className="flex min-w-0 items-center overflow-x-auto">
            {sections.map((item) => {
              const questions = item.question_groups.flatMap(
                (group) => group.questions
              );

              const marks = questions.reduce(
                (sum, question) => sum + question.marks,
                0
              );

              const score = questions.reduce(
                (sum, question) =>
                  sum + (entries.get(question.id)?.score ?? 0),
                0
              );

              const answered = questions.reduce(
                (sum, question) =>
                  sum + answeredSlots(question, answers[question.id]),
                0
              );

              const selected = item.id === section.id;

              const hasGrades = review.visible && questions.every(
                (question) =>
                  typeof entries.get(question.id)?.score === "number"
              );

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => goTo(item)}
                  className={[
                    "inline-flex min-h-[40px] shrink-0 items-center gap-2",
                    "border-b-2 border-solid px-4",
                    "text-[13px] font-medium leading-[1.5]",
                    selected
                      ? "border-[color:var(--primary)] text-[color:var(--primary)]"
                      : "border-transparent text-[color:var(--text)]",
                    "hover:bg-[var(--surface-hover)]"
                  ].join(" ")}
                >
                  {listening ? "Section" : "Passage"} {item.order_no}

                  <span
                    className="text-[12px] tabular-nums"
                    title={hasGrades ? "Điểm đạt được" : "Đã trả lời"}
                  >
                    {hasGrades ? score : answered}/{marks}
                  </span>
                </button>
              );
            })}

            {!listening && (
              <div className="ml-auto flex shrink-0 min-[768px]:hidden">
                <button
                  type="button"
                  onClick={() => setMobilePane("passage")}
                  aria-pressed={mobilePane === "passage"}
                  className="min-h-10 px-3 text-[13px]"
                >
                  Bài đọc
                </button>
                <button
                  type="button"
                  onClick={() => setMobilePane("questions")}
                  aria-pressed={mobilePane === "questions"}
                  className="min-h-10 px-3 text-[13px]"
                >
                  Câu hỏi
                </button>
              </div>
            )}
          </div>
        </div>

        <main
          className={[
            "min-h-0 min-w-0 flex-1 overflow-hidden",
            listening
              ? "flex justify-center px-4 py-3"
              : "grid grid-cols-[minmax(0,var(--passage-width,50fr))_12px_minmax(0,var(--questions-width,50fr))] bg-[var(--surface)] [@media(max-width:767px)]:flex"
          ].join(" ")}
        >
          <PassagePanel
            section={section}
            listening={listening}
            mobilePane={mobilePane}
          />

          {!listening && (
            <PanelDivider
              ratio={display.preferences.ratio}
              onChange={(ratio) => display.update({ ratio })}
            />
          )}

          <QuestionsPanel
            questionsPane={questionsPane}
            section={section}
            listening={listening}
            mobilePane={mobilePane}
            sectionMarks={sectionMarks}
            sectionQuestions={sectionQuestions}
            activeQuestion={current}
            setActiveQuestion={setActiveQuestion}
            attempt={attempt}
            disabled
            review={review}
          />
        </main>

        <nav
          aria-label="Điều hướng câu hỏi"
          className="flex min-w-0 shrink-0 items-center gap-2 border-t border-solid border-[color:var(--border)] bg-[var(--surface)] px-3 py-1"
        >
          <div className="flex min-w-0 flex-1 items-center gap-[5px] overflow-x-auto py-[2px]">
            {sectionQuestions.flatMap((question) => {
              const verdict = reviewVerdict(review, question.id);

              const tones = {
                correct:
                  "border-[color:var(--success,var(--primary))] text-[color:var(--success,var(--primary))]",
                incorrect:
                  "border-[color:var(--danger)] text-[color:var(--danger)]",
                partial:
                  "border-[color:var(--warning)] text-[color:var(--warning)]",
                neutral:
                  "border-[color:var(--control-border,var(--border))] text-[color:var(--text-muted)]"
              };

              const symbols = {
                correct: "✓",
                incorrect: "×",
                partial: "◐",
                neutral: "–"
              };

              return question.numbers.map((number) => (
                <button
                  key={question.id + "-" + number}
                  type="button"
                  onClick={() => goTo(section, question)}
                  aria-label={
                    "Câu " + number + ": " + verdict.label
                  }
                  aria-current={
                    current === question.id ? "true" : undefined
                  }
                  title={verdict.label}
                  className={[
                    "inline-flex h-[36px] min-w-[36px] shrink-0",
                    "items-center justify-center gap-1 rounded-[4px]",
                    "border border-solid px-1",
                    "text-[13px] font-medium tabular-nums",
                    tones[verdict.tone],
                    current === question.id
                      ? "ring-1 ring-inset ring-[color:var(--primary)]"
                      : "",
                    "hover:bg-[var(--surface-hover)]"
                  ].join(" ")}
                >
                  {number}
                  {review.visible && (
                    <span aria-hidden="true" className="text-[11px]">
                      {symbols[verdict.tone]}
                    </span>
                  )}
                </button>
              ));
            })}
          </div>
        </nav>
      </div>
    </FoundationTheme>
  );
}
