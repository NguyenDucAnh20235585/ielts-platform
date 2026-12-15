"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { foundationClasses } from "@/frontend/features/foundation/foundation-primitives";
import { FoundationTheme, FoundationThemeToggle } from "@/frontend/features/foundation/foundation-theme";
import { Markdown } from "@/frontend/features/student/components/markdown";
import { QuestionCard } from "@/frontend/features/student/components/question-card";
import { Badge, Brand, SkillBadge } from "@/frontend/features/student/components/ui";
import { QuestionButtons } from "@/frontend/features/student/components/workspace/question-navigator";
import type { Answers, Mode, StudentQuestion } from "@/frontend/features/student/types";
import { useAdminResource } from "../client-api";
import { versionUrl, type StudentContent, type VersionEditor } from "../client-types";
import { AdminIcon } from "../components/admin-icons";
import { Alert, Empty } from "../components/admin-ui";
import { MediaImage } from "../components/content-forms";
import {
  control,
  muted,
  scrollPane,
  smallSecondary,
  tabButton,
  textButton,
  themeTransition,
} from "../components/workspace-ui";

const surface = `shrink-0 border-solid border-[color:var(--border)] bg-[var(--surface)] ${themeTransition}`;
const horizontalPadding = "px-[24px] [@media(max-width:820px)]:px-[14px]";
const paneStyle = `${scrollPane} px-[28px] pt-[24px] pb-[44px] [scroll-padding-block:16px] [@media(max-width:1023px)]:px-[16px] [@media(max-width:767px)]:pt-[16px]`;
const rangeStyle = "h-[20px] cursor-pointer accent-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50";

export function AdminPreviewPage({ versionId }: { versionId: string }) {
  const url = "/api/admin/test-versions/" + encodeURIComponent(versionId);
  const version = useAdminResource<VersionEditor>(url);
  const [chosenMode, setChosenMode] = useState<Mode | null>(null);
  const modes = (["MOCK", "PRACTICE"] as const).filter(
    (mode) => version.data?.settings[mode === "MOCK" ? "mock" : "practice"].enabled,
  );
  const mode = chosenMode && modes.includes(chosenMode) ? chosenMode : modes[0];
  const preview = useAdminResource<StudentContent>(mode ? `${url}/preview?mode=${mode}` : null);
  const loading = version.loading || preview.loading;

  return (
    <FoundationTheme>
      <div
        className={[
          "flex h-dvh min-h-[520px] min-w-0 flex-col overflow-hidden bg-[var(--background)] font-sans",
          "[&_:focus-visible]:[outline:3px_solid_var(--brand-accent)]! [&_:focus-visible]:outline-offset-[5px]!",
          "[&_[tabindex]:focus-visible]:outline-offset-[-4px]! [&_input[data-workspace-local-focus]:focus-visible]:outline-none!",
        ].join(" ")}
      >
        <a className={foundationClasses.skipLink} href="#noi-dung-xem-truoc">
          Chuyển đến nội dung chính
        </a>
        <header
          className={`${surface} ${horizontalPadding} flex flex-wrap items-center gap-[14px] border-b py-[12px] [@media(max-width:820px)]:gap-[8px] [@media(max-width:820px)]:py-[8px]`}
        >
          <div className="flex [@media(max-width:820px)]:hidden">
            <Brand compact />
          </div>
          <Link className={textButton} href={versionUrl(versionId)}>
            <AdminIcon name="back" />
            <span>
              Quay lại<span className="[@media(max-width:380px)]:sr-only"> trình soạn</span>
            </span>
          </Link>
          <Badge teal>
            <AdminIcon name="eye" width="15" height="15" />
            Chế độ xem trước
          </Badge>
          {version.data && (
            <div className="ml-auto flex flex-wrap items-center gap-[10px] [@media(max-width:640px)]:order-last [@media(max-width:640px)]:w-full [@media(max-width:640px)]:justify-between">
              <SkillBadge type={version.data.test.type} />
              {mode && (
                <label className={`inline-flex min-w-0 items-center gap-[10px] whitespace-nowrap ${muted}`}>
                  Chế độ
                  <select
                    className={control}
                    value={mode}
                    disabled={preview.loading}
                    onChange={(event) => setChosenMode(event.target.value as Mode)}
                  >
                    {modes.map((value) => (
                      <option key={value} value={value}>
                        {value === "MOCK" ? "Thi thử" : "Luyện tập"}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}
          <div className={version.data ? "[@media(max-width:640px)]:ml-auto" : "ml-auto"}>
            <FoundationThemeToggle />
          </div>
        </header>
        <div
          className={`${horizontalPadding} flex shrink-0 items-center gap-[8px] border-b border-solid border-[color:var(--border)] bg-[var(--surface-hover)] py-[8px] text-[12px] leading-[1.6] text-[color:var(--on-secondary)] ${themeTransition}`}
        >
          <AdminIcon name="info" />
          <p>Trả lời thử để kiểm tra cách hiển thị. Không tạo lượt làm bài, không chấm điểm và không lưu vào lịch sử.</p>
        </div>
        <main
          id="noi-dung-xem-truoc"
          tabIndex={-1}
          aria-busy={loading}
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto [--warning:var(--primary)] [--warning-surface:var(--secondary)]"
        >
          {version.error ? (
            <Empty title="Chưa thể tải phiên bản" description={version.error} onRetry={() => void version.refresh()} />
          ) : loading ? (
            <Empty loading title="Đang tải bản xem trước…" />
          ) : preview.error ? (
            <Empty title="Chưa thể mở bản xem trước" description={preview.error} onRetry={() => void preview.refresh()} />
          ) : preview.data ? (
            <PreviewContent key={preview.data.test_version.mode} content={preview.data} />
          ) : (
            <Empty title="Chưa có chế độ để xem trước" />
          )}
        </main>
      </div>
    </FoundationTheme>
  );
}

function PreviewContent({ content }: { content: StudentContent }) {
  const { sections, test_version: version } = content;
  const [sectionId, setSectionId] = useState(sections[0]?.id);
  const [active, setActive] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [pane, setPane] = useState<"passage" | "questions">("questions");
  const listening = version.type === "LISTENING";
  const section = sections.find((item) => item.id === sectionId) ?? sections[0];
  if (!section) return <Empty title="Phiên bản chưa có section" description="Quay lại trình soạn để thêm nội dung." />;

  const questions = section.question_groups.flatMap((group) => group.questions);
  const answered = questions.filter((question) => Boolean(answers[question.id])).length;
  const current = active ?? questions[0]?.id ?? null;
  const variant = listening ? "listening" : "reading";

  function goTo(question: StudentQuestion) {
    setActive(question.id);
    setPane("questions");
    requestAnimationFrame(() => document.getElementById("question-" + question.id)?.scrollIntoView({ block: "start" }));
  }

  return (
    <>
      <div
        className={`${surface} ${horizontalPadding} flex flex-wrap items-center justify-between gap-x-[16px] gap-y-[4px] py-[12px]`}
      >
        <h1
          title={version.title}
          className="line-clamp-2 min-w-0 [overflow-wrap:anywhere] text-[18px]! font-[600]! tracking-[-0.3px]! text-[color:var(--text)]! [@media(max-width:560px)]:text-[16px]!"
        >
          {version.title}
        </h1>
        <span className={muted}>
          Phiên bản {version.version_number} ·{" "}
          {version.duration_seconds === null
            ? "Không giới hạn thời gian"
            : "Giới hạn " + Math.round(version.duration_seconds / 60) + " phút"}
        </span>
      </div>
      <div className={`${surface} ${horizontalPadding} flex items-center justify-between gap-[12px] border-b pb-[4px]`}>
        <nav
          aria-label={listening ? "Các phần nghe" : "Các bài đọc"}
          className="flex min-w-0 items-center gap-[4px] overflow-x-auto p-[8px] [scrollbar-width:thin]"
        >
          {sections.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`${tabButton} whitespace-nowrap`}
              aria-pressed={section.id === item.id}
              onClick={() => {
                setSectionId(item.id);
                setActive(null);
              }}
            >
              {listening ? "Section " : "Passage "}
              {item.order_no}
              {item.numbers && ` · ${item.numbers[0]}–${item.numbers[1]}`}
            </button>
          ))}
        </nav>
        <span role="status" className={`${muted} shrink-0 whitespace-nowrap`}>
          {answered}/{questions.length} <span className="[@media(max-width:560px)]:sr-only">mục đã trả lời thử</span>
        </span>
      </div>

      {listening ? (
        <PreviewAudio
          key={section.id + version.mode}
          url={section.audio?.url ?? null}
          title={section.title ?? "Section " + section.order_no}
          policy={version.settings}
        />
      ) : (
        <div
          role="group"
          aria-label="Nội dung hiển thị"
          className={`${surface} hidden justify-center gap-[8px] border-b py-[8px] [@media(max-width:767px)]:flex`}
        >
          <button type="button" className={tabButton} aria-pressed={pane === "passage"} onClick={() => setPane("passage")}>
            <AdminIcon name="book" /> Bài đọc
          </button>
          <button
            type="button"
            className={tabButton}
            aria-pressed={pane === "questions"}
            onClick={() => setPane("questions")}
          >
            <AdminIcon name="questions" /> Câu hỏi
          </button>
        </div>
      )}

      <div
        data-workspace-mode={variant}
        className={[
          "grid min-h-[180px] min-w-0 flex-1 grid-rows-1 [--passage-font-size:17px] [--question-font-size:15px]",
          "[&_[data-workspace-markdown]>*+*]:mt-[12px]! [&_[data-workspace-markdown]_a]:text-[color:var(--primary)]! [&_[data-workspace-markdown]_a]:underline!",
          listening ? "grid-cols-1" : "grid-cols-2 [@media(max-width:767px)]:grid-cols-1",
        ].join(" ")}
      >
        {!listening && (
          <section
            aria-label="Bài đọc"
            tabIndex={0}
            className={[
              paneStyle,
              "border-r border-solid border-[color:var(--border)] bg-[var(--surface)] [@media(max-width:767px)]:border-0",
              pane !== "passage" ? "[@media(max-width:767px)]:hidden" : "",
              themeTransition,
            ].join(" ")}
          >
            <span className="text-[11px] font-[600] tracking-[0.5px] text-[color:var(--primary)]">
              Reading Passage {section.order_no}
            </span>
            <h2
              className={`mt-[10px]! mb-[16px]! text-[22px]! leading-[1.5]! [overflow-wrap:anywhere] ${section.title ? "" : "[font-family:var(--serif)]"}`}
            >
              {section.title || "Reading Passage " + section.order_no}
            </h2>
            <div className="mb-[20px] leading-[1.8] text-[color:var(--text-muted)] empty:hidden">
              <Markdown workspace text={section.instruction} />
            </div>
            <Markdown workspace passage text={section.content} />
          </section>
        )}
        <section
          aria-label="Câu hỏi"
          tabIndex={0}
          className={[
            paneStyle,
            "text-[length:var(--question-font-size)] leading-[1.6] motion-safe:scroll-smooth [&_fieldset_button]:text-[12px]! [&_fieldset_button]:font-[500]!",
            listening
              ? "mx-auto w-full max-w-[980px] [&_fieldset]:mb-[16px]! [&_fieldset]:border! [&_fieldset]:p-[20px]! [@media(max-width:767px)]:[&_fieldset]:p-[14px]!"
              : "bg-[var(--surface)] [&_fieldset]:mb-[6px]! [&_fieldset]:border-b! [&_fieldset]:py-[16px]!",
            "[&_fieldset]:border-solid! [&_fieldset]:border-[color:var(--border)]! [&_fieldset:focus-within]:border-[color:var(--primary)]!",
            !listening && pane !== "questions" ? "[@media(max-width:767px)]:hidden" : "",
            themeTransition,
          ].join(" ")}
        >
          {listening && section.instruction && (
            <div className="mb-[16px]">
              <Markdown workspace text={section.instruction} />
            </div>
          )}
          {section.question_groups.map((group) => (
            <section className="mb-[24px]" key={group.id}>
              <div
                className={`mb-[16px] grid grid-cols-1 gap-[12px] rounded-[12px] bg-[var(--surface-hover)] p-[18px] leading-[1.8] [overflow-wrap:anywhere] empty:hidden [&_strong]:font-[600] ${themeTransition}`}
              >
                <Markdown workspace text={group.instruction} />
                <Markdown workspace text={group.content} />
                {group.options && group.questions.some((question) => question.type.startsWith("MATCHING_")) && (
                  <ul className="grid gap-[8px]">
                    {group.options.map((option) => (
                      <li
                        key={option.key}
                        className="flex items-baseline gap-[12px] rounded-[6px] bg-[var(--surface)] px-[12px] py-[8px] text-[13px]"
                      >
                        <strong className="min-w-[20px] text-[color:var(--primary)]">{option.key}</strong>
                        {option.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {group.image && <MediaImage key={group.image.url} url={group.image.url} />}
              {group.questions.map((question) => (
                <QuestionCard
                  key={question.id}
                  question={question}
                  workspaceVariant={variant}
                  value={answers[question.id] ?? null}
                  flagged={Boolean(flags[question.id])}
                  current={current === question.id}
                  disabled={false}
                  onChange={(answer) => setAnswers((values) => ({ ...values, [question.id]: answer }))}
                  onFlag={() => setFlags((values) => ({ ...values, [question.id]: !values[question.id] }))}
                  onFocus={() => setActive(question.id)}
                />
              ))}
            </section>
          ))}
          {!questions.length && <Empty title="Section chưa có câu hỏi" />}
        </section>
      </div>

      <footer
        className={`${surface} flex items-center gap-[16px] border-t px-[20px] py-[6px] [@media(max-width:820px)]:gap-[8px] [@media(max-width:820px)]:px-[12px]`}
      >
        <nav
          aria-label="Đi đến câu hỏi"
          className="flex min-w-0 flex-1 items-center gap-[10px] overflow-x-auto p-[8px] [scrollbar-width:thin] [&_button]:text-[13px]! [&_button]:font-[500]!"
        >
          <QuestionButtons
            questions={questions}
            answers={answers}
            flags={flags}
            current={current}
            onGo={goTo}
            variant={variant}
          />
        </nav>
        <button
          className={smallSecondary}
          type="button"
          onClick={() => {
            setAnswers({});
            setFlags({});
          }}
        >
          Xóa trả lời thử
        </button>
      </footer>
    </>
  );
}

function PreviewAudio({
  url,
  title,
  policy,
}: {
  url: string | null;
  title: string;
  policy: StudentContent["test_version"]["settings"];
}) {
  const player = useRef<HTMLAudioElement>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [plays, setPlays] = useState(0);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const atStart = useRef(true);
  const label = (value: number) => Math.floor(value / 60) + ":" + String(Math.floor(value % 60)).padStart(2, "0");
  if (!url)
    return (
      <div className={horizontalPadding}>
        <Alert danger>Audio chưa khả dụng. Kiểm tra đường dẫn tệp và cấu hình storage.</Alert>
      </div>
    );

  const reachedLimit = policy.max_plays !== null && plays >= policy.max_plays;
  async function play() {
    if (!player.current || !ready) return;
    if (playing) {
      if (policy.allow_pause) player.current.pause();
      return;
    }
    if ((ended && !policy.allow_replay) || (atStart.current && reachedLimit)) return;
    if (ended) player.current.currentTime = 0;
    try {
      await player.current.play();
      if (atStart.current) {
        setPlays((value) => value + 1);
        atStart.current = false;
      }
      setEnded(false);
      setError(null);
    } catch {
      setError("Trình duyệt chưa cho phép phát audio. Hãy thử bấm Phát lại.");
    }
  }
  return (
    <section
      className={`${surface} ${horizontalPadding} flex items-center gap-[16px] border-b py-[12px] [@media(max-width:767px)]:flex-wrap [@media(max-width:767px)]:gap-[10px]`}
      aria-label="Xem trước audio"
    >
      <audio
        ref={player}
        src={url}
        preload="auto"
        onCanPlay={() => setReady(true)}
        onLoadedMetadata={() => setDuration(Number.isFinite(player.current?.duration) ? player.current!.duration : 0)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={() => setTime(player.current?.currentTime ?? 0)}
        onEnded={() => {
          setEnded(true);
          setPlaying(false);
          atStart.current = true;
        }}
        onError={() => {
          setReady(false);
          setError("Không thể tải audio. Kiểm tra tệp hoặc thử tải lại.");
        }}
      />

      <button
        className={`grid size-[44px] shrink-0 place-items-center rounded-full bg-[var(--primary)] text-[color:var(--on-primary)] enabled:hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed! disabled:opacity-50 ${themeTransition}`}
        type="button"
        aria-label={playing ? "Tạm dừng audio" : ended ? "Phát lại audio" : "Phát audio"}
        disabled={!ready || (playing && !policy.allow_pause) || (ended && (!policy.allow_replay || reachedLimit))}
        onClick={() => void play()}
      >
        <AdminIcon name={playing ? "pause" : ended ? "replay" : "play"} width="24" height="24" />
      </button>
      <div className="min-w-0 flex-1 [@media(max-width:767px)]:basis-[calc(100%_-_54px)]">
        <div className="flex items-center justify-between gap-[10px] [@media(max-width:480px)]:flex-col [@media(max-width:480px)]:items-start [@media(max-width:480px)]:gap-0">
          <strong className="min-w-0 max-w-full truncate text-[13px] font-[600]" title={title}>
            {title}
          </strong>
          <span role="status" className={`${muted} shrink-0`}>
            {playing ? "Đang phát" : ready ? "Sẵn sàng" : "Đang tải"} · {plays}
            {policy.max_plays !== null ? "/" + policy.max_plays : ""} lần phát thử
          </span>
        </div>
        <input
          className={`${rangeStyle} block w-full`}
          type="range"
          aria-label="Vị trí audio"
          disabled={!ready || !policy.allow_seek}
          min={0}
          max={duration || 1}
          step={0.1}
          value={Math.min(time, duration || 1)}
          onChange={(event) => {
            if (player.current && policy.allow_seek) {
              player.current.currentTime = event.target.valueAsNumber;
              setTime(event.target.valueAsNumber);
            }
          }}
        />
        {error && (
          <div
            role="alert"
            className="mt-[8px] flex flex-wrap items-center gap-[10px] text-[12px] text-[color:var(--danger)]"
          >
            {error}
            <button
              className={textButton}
              type="button"
              onClick={() => {
                setError(null);
                player.current?.load();
              }}
            >
              Tải lại
            </button>
          </div>
        )}
      </div>
      <span className={`${muted} whitespace-nowrap tabular-nums`}>
        {label(time)} / {label(duration)}
      </span>
      <label className="ml-auto flex items-center gap-[8px] text-[color:var(--text-muted)]">
        <AdminIcon name="volume" />
        <input
          className={`${rangeStyle} w-[80px]`}
          type="range"
          aria-label="Âm lượng"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(event) => {
            setVolume(event.target.valueAsNumber);
            if (player.current) player.current.volume = event.target.valueAsNumber;
          }}
        />
      </label>
    </section>
  );
}
