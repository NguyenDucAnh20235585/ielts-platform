"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { AppIcon } from "@/frontend/components/ui/icons";
import FoundationIcon from "@/frontend/features/foundation/foundation-icons";
import { StudentThemeShell, StudentThemeStatus } from "../components/student-theme-shell";
import { dateLabel, durationLabel, modeLabel } from "../format";
import { useStudent } from "../state/student-context";
import { useResource } from "../state/use-resource";
import type { HistoryItem, Paginated, Skill } from "../types";

const skills = [
  { type: "READING", label: "Reading", icon: "book", description: "Rèn kỹ năng đọc hiểu qua các dạng câu hỏi." },
  { type: "LISTENING", label: "Listening", icon: "headphones", description: "Làm quen với các bài nghe và cấu trúc đề." },
] as const;

const themeTransition = "motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,transform_180ms_ease]";
const cardClassName = `min-w-0 border border-solid border-[color:var(--border)] bg-[var(--surface)] ${themeTransition}`;
const linkedCardClassName = `${cardClassName} [&:hover]:border-[color:var(--brand-accent)] [&:hover]:bg-[var(--surface-hover)]`;
const primaryButtonClassName = [
  "inline-flex shrink-0 items-center justify-center gap-[9px] rounded-[8px] border border-solid border-[color:var(--primary)]",
  "bg-[var(--primary)] text-[color:var(--on-primary)]! font-[600] leading-[1.6] [&_svg]:shrink-0",
  "[&:hover]:border-[color:var(--primary-hover)] [&:hover]:bg-[var(--primary-hover)]",
  themeTransition,
].join(" ");
const textLinkClassName = [
  "inline-flex min-h-[32px] items-center justify-center gap-[6px] text-[color:var(--brand-accent)]! font-[500] leading-[1.6]",
  "underline-offset-[4px] [&:hover]:underline! [&_svg]:shrink-0",
  themeTransition,
].join(" ");
const pillClassName = `inline-flex items-center justify-center gap-[5px] rounded-[6px] border border-solid border-[color:var(--border)] px-[9px] py-[4px] text-[10px] font-[500] leading-[1.7] ${themeTransition}`;

function SectionHeading({ id, title, children }: { id: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-[16px] flex min-h-[32px] flex-wrap items-center justify-between gap-x-[16px] gap-y-[8px] [@media(max-width:600px)]:mb-[14px] [@media(max-width:600px)]:gap-x-[10px] [@media(max-width:600px)]:gap-y-[6px]">
      <h2 id={id} className="m-0 text-[18px] font-[600] tracking-[-0.3px] leading-[1.6] [@media(max-width:600px)]:text-[16px]">
        {title}
      </h2>
      {children}
    </div>
  );
}

function PracticeSkills() {
  return (
    <section aria-labelledby="skills-heading">
      <SectionHeading id="skills-heading" title="Luyện tập theo kỹ năng" />
      <div className="grid grid-cols-2 gap-[20px] [@media(max-width:600px)]:grid-cols-1 [@media(max-width:600px)]:gap-[12px]">
        {skills.map((skill) => (
          <Link
            key={skill.type}
            href={`/student/tests?type=${skill.type}`}
            aria-label={`Luyện ${skill.label}`}
            className={[
              linkedCardClassName,
              "group flex min-h-[148px] items-center gap-[22px] rounded-[16px] px-[28px] py-[26px]",
              "motion-safe:[&:hover]:[transform:translateY(-2px)] focus-visible:border-[color:var(--brand-accent)]",
              "[@media(max-width:1100px)_and_(width>900px)]:gap-[16px] [@media(max-width:1100px)_and_(width>900px)]:p-[24px]",
              "[@media(max-width:900px)_and_(width>600px)]:min-h-[146px] [@media(max-width:900px)_and_(width>600px)]:gap-[14px]",
              "[@media(max-width:900px)_and_(width>380px)]:p-[22px] [@media(max-width:600px)_and_(width>380px)]:gap-[18px]",
              "[@media(max-width:600px)]:min-h-[126px] [@media(max-width:600px)]:rounded-[14px]",
              "[@media(max-width:380px)]:gap-[14px] [@media(max-width:380px)]:p-[20px]",
            ].join(" ")}
          >
            <FoundationIcon
              name={skill.icon}
              strokeWidth="1.2"
              className={`size-[52px] shrink-0 text-[color:var(--primary)] [@media(max-width:1100px)_and_(width>380px)]:size-[44px] [@media(max-width:380px)]:size-[38px] ${themeTransition}`}
            />
            <div className="min-w-0 flex-1">
              <h3 className="m-0 mb-[8px] [font-family:var(--serif)] text-[29px] font-[700] tracking-[-0.6px] leading-[1.2] [@media(max-width:900px)_and_(width>380px)]:text-[26px] [@media(max-width:380px)]:text-[25px]">
                {skill.label}
              </h3>
              <p className={`m-0 text-[color:var(--text-muted)] text-[12px] leading-[1.8] [@media(max-width:600px)]:text-[11px] ${themeTransition}`}>
                {skill.description}
              </p>
            </div>
            <span
              aria-hidden="true"
              className={[
                "grid size-[34px] shrink-0 place-items-center rounded-full border border-solid border-[color:var(--primary)] bg-[var(--primary)] text-[color:var(--on-primary)]",
                "group-[:is(:hover,:focus-visible)]:border-[color:var(--primary-hover)] group-[:is(:hover,:focus-visible)]:bg-[var(--primary-hover)]",
                "[@media(max-width:900px)]:size-[30px]",
                themeTransition,
              ].join(" ")}
            >
              <AppIcon name="arrow" width="18" height="18" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function SkillPill({ type }: { type: Skill }) {
  return (
    <span className={`${pillClassName} bg-[var(--secondary)] text-[color:var(--on-secondary)]`}>
      <AppIcon name={type === "LISTENING" ? "headphones" : "book"} width="14" height="14" />
      {type === "LISTENING" ? "Listening" : "Reading"}
    </span>
  );
}

function ActiveAttemptCard({ item }: { item: HistoryItem }) {
  return (
    <article className={`${cardClassName} rounded-[16px] p-[22px] [@media(max-width:600px)]:p-[18px]`}>
      <div className="flex flex-wrap gap-[8px]">
        <SkillPill type={item.test.type} />
        <span className={`${pillClassName} bg-[var(--background)] text-[color:var(--text-muted)]`}>
          {item.status === "CREATED" ? "Đang chuẩn bị" : modeLabel(item.mode)}
        </span>
      </div>
      <h3 className="mt-[14px] mb-[10px] line-clamp-2 text-[15px] font-[600] leading-[1.7] [overflow-wrap:anywhere] [@media(max-width:600px)]:text-[14px]" title={item.test.title}>
        {item.test.title}
      </h3>
      <p className={`m-0 flex items-start gap-[7px] text-[color:var(--text-muted)] text-[11px] leading-[1.9] ${themeTransition}`}>
        <AppIcon name="clock" className="mt-[3px] shrink-0" width="15" height="15" />
        {item.started_at ? "Bắt đầu: " + dateLabel(item.started_at) : "Bài đã được chuẩn bị, chưa tính giờ."}
      </p>
      <div className={`mt-[18px] flex justify-end border-t border-solid border-[color:var(--border)] pt-[16px] ${themeTransition}`}>
        <Link
          className={`${primaryButtonClassName} min-h-[38px] px-[14px] py-[8px] text-[11px]`}
          href={`/student/attempts/${item.id}`}
          aria-label={`Tiếp tục ${item.test.title}`}
        >
          Tiếp tục<AppIcon name="arrow" width="16" height="16" />
        </Link>
      </div>
    </article>
  );
}

function RecentResult({ item }: { item: HistoryItem }) {
  return (
    <li>
      <Link
        href={`/student/attempts/${item.id}/result`}
        className={[
          linkedCardClassName,
          "grid grid-cols-[38px_minmax(0,1fr)_auto_17px] items-center gap-[12px] rounded-[14px] p-[18px]",
          "[@media(max-width:600px)]:grid-cols-[36px_minmax(0,1fr)_auto] [@media(max-width:600px)]:gap-[10px]",
          "[@media(max-width:600px)_and_(width>380px)]:p-[16px] [@media(max-width:380px)]:px-[12px] [@media(max-width:380px)]:py-[14px]",
        ].join(" ")}
      >
        <span className={`grid size-[38px] place-items-center rounded-[9px] bg-[var(--secondary)] text-[color:var(--on-secondary)] [@media(max-width:600px)]:size-[36px] ${themeTransition}`}>
          <AppIcon name={item.test.type === "LISTENING" ? "headphones" : "book"} width="20" height="20" />
        </span>
        <span className="flex min-w-0 flex-col gap-[6px]">
          <strong className="line-clamp-2 text-[12px] font-[600] leading-[1.8] [overflow-wrap:anywhere]" title={item.test.title}>
            {item.test.title}
          </strong>
          <span className={`text-[color:var(--text-muted)] text-[10px] leading-[1.8] ${themeTransition}`}>
            {dateLabel(item.submitted_at)} · {durationLabel(item.time_taken_seconds)}
          </span>
        </span>
        <span className="flex flex-col items-end gap-[3px]">
          <strong className="text-[21px] font-[600] leading-[1.2] tabular-nums [@media(max-width:600px)]:text-[19px]">
            {item.raw_score}<small className={`text-[color:var(--text-muted)] text-[12px] font-[400] ${themeTransition}`}>/{item.max_score ?? "—"}</small>
          </strong>
          <span className={`text-[color:var(--text-muted)] text-[9px] leading-[1.6] ${themeTransition}`}>câu đúng</span>
        </span>
        <AppIcon name="arrow" className={`text-[color:var(--brand-accent)] [@media(max-width:600px)]:hidden ${themeTransition}`} width="17" height="17" />
      </Link>
    </li>
  );
}

export function OverviewPage() {
  const { user, logout } = useStudent();
  const ongoing = useResource<Paginated<HistoryItem>>("/api/attempts?status=IN_PROGRESS&limit=3");
  const prepared = useResource<Paginated<HistoryItem>>("/api/attempts?status=CREATED&limit=3");
  const submitted = useResource<Paginated<HistoryItem>>("/api/attempts?status=SUBMITTED&limit=1");
  const automatic = useResource<Paginated<HistoryItem>>("/api/attempts?status=AUTO_SUBMITTED&limit=1");
  const recent = useResource<Paginated<HistoryItem>>("/api/attempts?limit=6");
  const active = [...(ongoing.data?.items ?? []), ...(prepared.data?.items ?? [])];
  const results = recent.data?.items.filter((item) => item.raw_score !== null) ?? [];
  const stats = [
    { label: "Đang làm bài", value: ongoing.data?.pagination.total ?? "—", icon: "clock" },
    { label: "Đang chuẩn bị", value: prepared.data?.pagination.total ?? "—", icon: "clipboard" },
    { label: "Đã hoàn thành", value: submitted.data && automatic.data ? submitted.data.pagination.total + automatic.data.pagination.total : "—", icon: "check" },
  ] as const;

  return (
    <StudentThemeShell user={user} onLogout={logout}>
      <div className={`flex min-w-0 flex-col gap-[32px] text-[color:var(--text)] text-[14px] leading-[1.6] [@media(max-width:600px)]:gap-[26px] ${themeTransition}`}>
        <section
          className="flex items-center justify-between gap-[28px] [@media(max-width:600px)]:flex-col [@media(max-width:600px)]:items-stretch [@media(max-width:600px)]:gap-[20px]"
          aria-labelledby="overview-heading"
        >
          <div className="min-w-0">
            <span className={`mb-[10px] inline-block text-[color:var(--primary)] text-[10px] font-[600] tracking-[1.8px] leading-[1.8] ${themeTransition}`}>
              KHU VỰC HỌC VIÊN
            </span>
            <h1
              id="overview-heading"
              className="m-0 text-[clamp(27px,3vw,36px)] font-[700] tracking-[-0.8px] leading-[1.4] [overflow-wrap:anywhere] [@media(max-width:600px)]:tracking-[-0.5px] [@media(max-width:380px)]:text-[25px]"
            >
              Xin chào, {user.profile.display_name || "bạn"}!
            </h1>
            <p className={`mt-[12px] mb-0 max-w-[650px] text-[color:var(--text-muted)] text-[13px] leading-[1.9] [@media(max-width:600px)]:text-[12px] ${themeTransition}`}>
              Tiếp tục bài đang làm hoặc chọn một đề mới để bắt đầu buổi luyện tập.
            </p>
          </div>
          <Link href="/student/tests" className={`${primaryButtonClassName} min-h-[44px] px-[18px] py-[11px] text-[12px] [@media(max-width:600px)]:self-start`}>
            Khám phá đề<AppIcon name="arrow" width="18" height="18" />
          </Link>
        </section>

        <section className="grid grid-cols-3 gap-[18px] [@media(max-width:600px)]:gap-[8px]" aria-label="Thống kê làm bài">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className={[
                cardClassName,
                "flex items-center justify-between gap-[16px] rounded-[16px] px-[24px] py-[22px]",
                "[@media(max-width:900px)]:gap-[12px] [@media(max-width:900px)_and_(width>600px)]:p-[20px]",
                "[@media(max-width:600px)]:flex-col-reverse [@media(max-width:600px)]:items-start [@media(max-width:600px)]:rounded-[12px] [@media(max-width:600px)]:py-[14px]",
                "[@media(max-width:600px)_and_(width>380px)]:px-[12px] [@media(max-width:380px)]:px-[10px]",
              ].join(" ")}
            >
              <div>
                <p
                  className={[
                    "m-0 mb-[8px] text-[color:var(--text-muted)] text-[12px] leading-[1.7]",
                    "[@media(max-width:600px)]:mb-[6px] [@media(max-width:600px)]:min-h-[36px] [@media(max-width:600px)]:leading-[1.8]",
                    "[@media(max-width:600px)_and_(width>380px)]:text-[10px] [@media(max-width:380px)]:text-[9px]",
                    themeTransition,
                  ].join(" ")}
                >
                  {stat.label}
                </p>
                <strong className="block text-[32px] font-[600] tracking-[-1px] leading-[1.2] tabular-nums [@media(max-width:600px)]:text-[27px]">
                  {stat.value}
                </strong>
              </div>
              <span
                className={[
                  "grid size-[46px] shrink-0 place-items-center rounded-[12px] bg-[var(--secondary)] text-[color:var(--on-secondary)]",
                  "[@media(max-width:900px)_and_(width>600px)]:size-[38px]",
                  "[@media(max-width:600px)]:size-[34px] [@media(max-width:600px)]:rounded-[9px] [@media(max-width:600px)]:[&_svg]:size-[19px]",
                  themeTransition,
                ].join(" ")}
              >
                {stat.icon === "clipboard"
                  ? <FoundationIcon name="clipboard" width="23" height="23" />
                  : <AppIcon name={stat.icon} width="23" height="23" />}
              </span>
            </article>
          ))}
        </section>

        <PracticeSkills />

        <div className="grid grid-cols-2 items-start gap-[28px] [@media(max-width:1100px)_and_(width>900px)]:gap-[20px] [@media(max-width:900px)]:grid-cols-1">
          <section className="min-w-0" aria-labelledby="active-heading">
            <SectionHeading id="active-heading" title="Tiếp tục bài đang làm" />
            {ongoing.loading || prepared.loading ? (
              <StudentThemeStatus loading title="Đang tải bài đang làm…" />
            ) : ongoing.error || prepared.error ? (
              <StudentThemeStatus error title="Chưa thể tải bài đang làm" description={(ongoing.error ?? prepared.error)?.message}
                onRetry={() => { ongoing.reload(); prepared.reload(); }} />
            ) : !active.length ? (
              <StudentThemeStatus title="Chưa có bài đang làm" icon="book" description="Bạn chưa có bài làm dở. Chọn một đề để bắt đầu.">
                <Link href="/student/tests" className={`${textLinkClassName} text-[12px]`}>
                  Đến thư viện đề<AppIcon name="arrow" width="16" height="16" />
                </Link>
              </StudentThemeStatus>
            ) : (
              <div className="flex flex-col gap-[16px]">
                {active.map((item) => <ActiveAttemptCard key={item.id} item={item} />)}
              </div>
            )}
          </section>

          <section className="min-w-0" aria-labelledby="results-heading">
            <SectionHeading id="results-heading" title="Kết quả gần đây">
              <Link className={`${textLinkClassName} text-[12px] [@media(max-width:600px)]:text-[11px]`} href="/student/history">
                Xem lịch sử<AppIcon name="arrow" width="15" height="15" />
              </Link>
            </SectionHeading>
            {recent.loading ? (
              <StudentThemeStatus loading title="Đang tải kết quả…" />
            ) : recent.error ? (
              <StudentThemeStatus error title="Chưa thể tải kết quả" description={recent.error.message} onRetry={recent.reload} />
            ) : !results.length ? (
              <StudentThemeStatus title="Chưa có kết quả gần đây" icon="history" description="Kết quả sẽ xuất hiện ở đây sau khi bạn hoàn tất bài làm." />
            ) : (
              <ul className="m-0 flex list-none flex-col gap-[12px] p-0">
                {results.map((item) => <RecentResult key={item.id} item={item} />)}
              </ul>
            )}
          </section>
        </div>
      </div>
    </StudentThemeShell>
  );
}
