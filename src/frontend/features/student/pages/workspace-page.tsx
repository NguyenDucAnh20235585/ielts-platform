"use client";


import { useEffect, useRef, useState } from "react";
import { FoundationTheme } from "@/frontend/features/foundation/foundation-theme";
import { foundationClasses } from "@/frontend/features/foundation/foundation-primitives";
import { useAttempt } from "../state/use-attempt";
import { startStudentAttempt } from "../state/start-attempt";
import { errorText } from "../api";
import { useStudent } from "../state/student-context";
import { StudentThemeShell, StudentThemeStatus } from "../components/student-theme-shell";

import { answeredSlots, dateLabel } from "../format";

import { ListeningPlayer } from "../components/listening-player";

import type { StudentQuestion, StudentSection } from "../types";
import { WorkspaceHeader } from "../components/workspace/workspace-header";
import { SectionTabs } from "../components/workspace/section-tabs";
import { PassagePanel } from "../components/workspace/passage-panel";
import { QuestionsPanel } from "../components/workspace/questions-panel";
import { QuestionNavigator } from "../components/workspace/question-navigator";
import { SubmitDialog, NavigatorDialog } from "../components/workspace/workspace-dialogs";
import { WorkspaceNotice } from "../components/workspace/workspace-notice";
import { useWorkspaceDisplay, WorkspaceSettings, PanelDivider } from "../components/workspace/workspace-display";
import s from "./workspace.module.css";

type Cursor = { section: string; question: string | null };

export function WorkspacePage({ attemptId }: { attemptId: string }) {
  const attempt = useAttempt(attemptId);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const startRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      startRequest.current?.abort();
      startRequest.current = null;
    };
  }, [attemptId]);

  async function beginUnstarted() {
    if (!attempt.unstarted || startRequest.current) return;

    const controller = new AbortController();
    startRequest.current = controller;

    setStarting(true);
    setStartError(null);

    try {
      const destination = await startStudentAttempt(
        attemptId,
        controller.signal,
      );

      if (controller.signal.aborted) return;

      window.location.replace(destination);
    } catch (err) {
      if (controller.signal.aborted) return;

      setStartError(errorText(err));
      setStarting(false);
      startRequest.current = null;
    }
  }
  const display = useWorkspaceDisplay(true);
  const [volume, setVolume] = useState(1);
  const { user, logout } = useStudent();
  const [sectionId, setSectionId] = useState<string | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<"passage" | "questions">("questions");
  const [submitOpen, setSubmitOpen] = useState(false);
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const submitDialog = useRef<HTMLDialogElement>(null);
  const navigatorDialog = useRef<HTMLDialogElement>(null);
  const questionsPane = useRef<HTMLDivElement>(null);
  const navigateScroll = useRef(false);
  const cursorReady = useRef(false);
  const data = attempt.payload;
  const sections = data?.sections ?? [];
  const section = sections.find((item) => item.id === sectionId) ?? sections[0];
  const sectionQuestions = section?.question_groups.flatMap((group) => group.questions) ?? [];
  const allQuestions = sections.flatMap((item) => item.question_groups.flatMap((group) => group.questions));
  const answered = allQuestions.reduce((sum, question) => sum + answeredSlots(question, attempt.answers[question.id]), 0);
  const sectionMarks = sectionQuestions.reduce((sum, question) => sum + question.marks, 0);
  const flagged = allQuestions.filter((question) => attempt.flags[question.id]).reduce((sum, question) => sum + question.numbers.length, 0);
  const cursorKey = "ielts:cursor:" + user.id + ":" + attemptId;
  const listening = data?.test_version.type === "LISTENING";
  const disabled = attempt.submitting || attempt.expired;
  useEffect(() => {
    if (!data?.sections) return;
    let active = true;
    cursorReady.current = false;
    let cursor: Cursor | null = null;
    try { cursor = JSON.parse(localStorage.getItem(cursorKey) ?? "null") as Cursor | null; } catch {}
    const restored = data.sections.find((item) => item.id === cursor?.section) ?? data.sections[0];
    const questionIds = restored?.question_groups.flatMap((group) => group.questions.map((question) => question.id)) ?? [];
    void Promise.resolve().then(() => {
      if (!active || !restored) return;
      cursorReady.current = true;
      navigateScroll.current = true;
      setSectionId(restored.id);
      setActiveQuestion(cursor?.question && questionIds.includes(cursor.question) ? cursor.question : questionIds[0] ?? null);
    });
    return () => { active = false; cursorReady.current = false; };
  }, [data, cursorKey]);
  useEffect(() => {
    if (!section || !cursorReady.current) return;
    try { localStorage.setItem(cursorKey, JSON.stringify({ section: section.id, question: activeQuestion })); } catch {}
    if (!navigateScroll.current || !activeQuestion) return;
    const frame = requestAnimationFrame(() => {
      const node = document.getElementById("question-" + activeQuestion);
      const pane = questionsPane.current;
      if (node && pane) pane.scrollTo({ top: pane.scrollTop + node.getBoundingClientRect().top - pane.getBoundingClientRect().top - 12,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      navigateScroll.current = false;
    });
    return () => cancelAnimationFrame(frame);
  }, [section, activeQuestion, mobilePane, cursorKey]);
  useEffect(() => {
    const dialog = submitDialog.current;
    if (!dialog) return;
    if (submitOpen && !attempt.expired && !dialog.open) dialog.showModal();
    else if ((!submitOpen || attempt.expired) && dialog.open) dialog.close();
  }, [submitOpen, attempt.expired]);
  useEffect(() => {
    const dialog = navigatorDialog.current;
    if (!dialog) return;
    if (navigatorOpen && !dialog.open) dialog.showModal();
    else if (!navigatorOpen && dialog.open) dialog.close();
  }, [navigatorOpen]);
  function goTo(target: StudentSection, question?: StudentQuestion) {
    setSectionId(target.id); setActiveQuestion(question?.id ?? target.question_groups[0]?.questions[0]?.id ?? null);
    setMobilePane("questions");
    setNavigatorOpen(false);

    if (listening && !question) {
      navigateScroll.current = false;
      questionsPane.current?.scrollTo({ top: 0, behavior: "instant" });
    } else {
      navigateScroll.current = true;
    }
  }
  if (attempt.loading) return <StudentThemeShell user={user} onLogout={logout} centered>
    <StudentThemeStatus headingAs="h1" loading title="Đang khôi phục bài làm…" description="Đang tải nội dung và đáp án đã lưu của bạn." />
  </StudentThemeShell>;
  if (attempt.unstarted) return (
    <StudentThemeShell user={user} onLogout={logout} centered>
      <StudentThemeStatus
        headingAs="h1"
        title="Bài làm chưa bắt đầu"
        description="Thời gian, nếu có, chỉ được tính khi bạn bắt đầu làm bài."
      >
        {startError && (
          <p
            role="alert"
            className="text-[13px] text-[color:var(--danger)]"
          >
            {startError}
          </p>
        )}

        <button
          type="button"
          disabled={starting}
          aria-busy={starting}
          onClick={() => void beginUnstarted()}
          className="min-h-[44px] rounded-[8px] px-5 py-2 bg-[var(--primary)] text-[color:var(--on-primary)] text-[14px] font-bold hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {starting ? "Đang bắt đầu…" : "Bắt đầu làm bài"}
        </button>
      </StudentThemeStatus>
    </StudentThemeShell>
  );

  if (!data || !section) return <StudentThemeShell user={user} onLogout={logout} centered>
    <StudentThemeStatus headingAs="h1" error title="Chưa thể mở bài làm" description={attempt.error ?? "Nội dung bài chưa sẵn sàng."} onRetry={attempt.reload} />
  </StudentThemeShell>;
  const saveLabel = { saved: attempt.savedAt ? "Đã lưu lúc " + dateLabel(attempt.savedAt, true) : "Chưa có thay đổi", saving: "Đang lưu…", pending: "Chờ đồng bộ", offline: "Mất kết nối · lưu trên thiết bị", error: "Lưu chưa thành công" }[attempt.saveState];
  const questionNavigator = (
    <QuestionNavigator
      sectionQuestions={sectionQuestions}
      attempt={attempt}
      activeQuestion={activeQuestion}
      goTo={goTo}
      section={section}
      sections={sections}
      disabled={disabled}
      setNavigatorOpen={setNavigatorOpen}
      setSubmitOpen={setSubmitOpen}
    />
  );

  return <FoundationTheme><div className={[s.workspace, "flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-[var(--background)] text-[color:var(--text)] [font-family:Segoe_UI,system-ui,Arial,sans-serif] text-[15px] leading-[1.6] font-[400] [--passage-font-size:17px] [--question-font-size:15px]", listening ? s.listeningWorkspace + " relative" : "relative"].join(" ")} data-quiet-workspace="true" data-workspace-mode={listening ? "listening" : "reading"} data-adaptive-layout={listening ? undefined : display.layout} style={display.style}>
    <a className={foundationClasses.skipLink} href="#noi-dung-bai-lam">Chuyển đến nội dung làm bài</a>
    <WorkspaceHeader displaySettings={
      <WorkspaceSettings
        adaptive={!listening}
        showPassage={!listening}
        layout={display.layout}
        preferences={display.preferences}
        onChange={display.update}
        audio={listening ? { volume, onChange: setVolume } : undefined}
      />
    } data={data} attempt={attempt} disabled={disabled} saveLabel={saveLabel} setSubmitOpen={setSubmitOpen} />
    {(attempt.error || attempt.cacheWarning) && <div className="shrink-0 px-[28px] pt-[10px] [@media(max-width:767px)]:px-4"><WorkspaceNotice danger={Boolean(attempt.error)}><span>{attempt.error || attempt.cacheWarning}</span>
      <button type="button" className="min-h-[32px] px-[8px] py-[4px] border-0 rounded-[4px] bg-transparent [color:inherit] text-[12px] font-[600] underline underline-offset-[4px] leading-[1.5] [&:hover:not(:disabled)]:bg-[var(--surface-hover)] [&:hover:not(:disabled)]:text-[color:var(--brand-accent)]" disabled={attempt.submitting} onClick={() => { if (attempt.expired) void attempt.submit(true); else void attempt.flush().catch(() => {}); }}>{attempt.expired ? "Thử nộp lại" : "Đồng bộ lại"}</button>
    </WorkspaceNotice></div>}
    {attempt.expired && <div className="shrink-0 border-b border-solid border-[color:var(--danger)] bg-[var(--danger-surface)] px-[28px] py-[10px] text-[13px] font-medium leading-[1.6] text-[color:var(--danger)] [@media(max-width:767px)]:px-4" role="status">Đã hết thời gian. {attempt.submitting ? "Đang hoàn tất bài làm…" : "Đáp án đã được khóa. Hệ thống đang hoàn tất bài làm."}</div>}
    <SectionTabs
      listening={listening}
      sections={sections}
      section={section}
      answered={answered}
      total={data.test_version.question_count}
      goTo={goTo}
    />

    {listening && <ListeningPlayer sections={sections} version={data.test_version} attemptId={attemptId} selectedSection={section.id} disabled={disabled}
      volume={volume} onVolumeChange={setVolume}
      onSection={(id) => {
        navigateScroll.current = false;
        setSectionId(id);
        setActiveQuestion(null);
        questionsPane.current?.scrollTo({ top: 0, behavior: "instant" });
      }} />}
    <main data-adaptive-main={listening ? undefined : ""} id="noi-dung-bai-lam" className={["min-w-0 min-h-0 overflow-hidden focus-visible:[outline:3px_solid_var(--brand-accent)] focus-visible:[outline-offset:-4px]", listening ? "flex [flex:1] justify-center gap-[20px] px-[28px] py-[20px] [@media(max-width:1200px)_and_(width>767px)]:gap-[16px] [@media(max-width:1200px)_and_(width>767px)]:px-[20px] [@media(max-width:1200px)_and_(width>767px)]:py-[16px] [@media(max-width:767px)]:gap-0 [@media(max-width:767px)]:px-[12px] [@media(max-width:767px)]:py-[14px]" : "grid [flex:1_1_0] grid-cols-[minmax(0,var(--passage-width,50fr))_12px_minmax(0,var(--questions-width,50fr))] gap-0 p-0 bg-[var(--surface)] [@media(max-width:767px)]:flex [@media(min-width:768px)_and_(min-height:480px)]:grid-rows-[minmax(0,1fr)]"].join(" ")} tabIndex={-1}>
      <PassagePanel adaptive={!listening} section={section} listening={listening} mobilePane={mobilePane} />
      {!listening && <PanelDivider adaptive layout={display.layout} ratio={display.ratio} onChange={display.updateRatio} />}
      <QuestionsPanel adaptive={!listening} questionsPane={questionsPane} section={section} listening={listening} mobilePane={mobilePane} sectionMarks={sectionMarks} sectionQuestions={sectionQuestions} activeQuestion={activeQuestion} setActiveQuestion={setActiveQuestion} attempt={attempt} disabled={disabled} />
    </main>
    {questionNavigator}
    <SubmitDialog submitDialog={submitDialog} setSubmitOpen={setSubmitOpen} answered={answered} flagged={flagged} data={data} attempt={attempt} />
    <NavigatorDialog navigatorDialog={navigatorDialog} setNavigatorOpen={setNavigatorOpen} sections={sections} listening={listening} attempt={attempt} activeQuestion={activeQuestion} goTo={goTo} />
  </div></FoundationTheme>;
}
