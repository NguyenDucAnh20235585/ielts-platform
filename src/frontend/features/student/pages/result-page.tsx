"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AppIcon } from "@/frontend/components/ui/icons";
import { Markdown } from "../components/markdown";
import { QuestionCard } from "../components/question-card";
import { StudentThemeShell, StudentThemeStatus } from "../components/student-theme-shell";
import { answerLabel, dateLabel, durationLabel, modeLabel, skillLabel } from "../format";
import { useStudent } from "../state/student-context";
import { useResource } from "../state/use-resource";
import type { AnswerValue, AttemptPayload, ResultPayload, StudentGroup, StudentSection, TestDetail } from "../types";

type Result = ResultPayload["result"];
type ReviewAnswer = ResultPayload["answers"][number];

const themeTransition = "motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]";
const cardClassName = `min-w-0 border border-solid border-[color:var(--border)] bg-[var(--surface)] ${themeTransition}`;
const linkClassName = `inline-flex items-center gap-[7px] text-[color:var(--brand-accent)]! underline-offset-[4px] [&:hover]:underline! ${themeTransition}`;
const actionClassName = `inline-flex min-h-[44px] items-center justify-center gap-[9px] rounded-[8px] border border-solid py-[11px] leading-[1.6]! ${themeTransition}`;
const secondaryActionClassName = [
  actionClassName,
  "border-[color:var(--control-border)] bg-[var(--surface)] px-[16px] text-[color:var(--text)]! text-[12px] font-[500]",
  "[&:hover]:border-[color:var(--brand-accent)] [&:hover]:bg-[var(--surface-hover)] [&:hover]:text-[color:var(--brand-accent)]!",
  "[@media(max-width:600px)]:min-w-0 [@media(max-width:600px)]:flex-1 [@media(max-width:600px)]:px-[12px] [@media(max-width:600px)]:text-[11px]",
].join(" ");
const sectionNumberClassName = [
  "grid size-[34px] shrink-0 place-items-center rounded-[8px] bg-[var(--secondary)] text-[color:var(--on-secondary)] text-[12px] font-[600]",
  "[@media(max-width:600px)]:size-[29px] [@media(max-width:600px)]:text-[11px]",
  themeTransition,
].join(" ");

function ScoreCard({ result }: { result: Result }) {
  const bandClassName = "mt-[18px] border-t border-solid border-current pt-[16px] [@media(max-width:800px)]:col-span-full [@media(max-width:800px)]:mt-[8px] [@media(max-width:800px)]:pt-[12px]";

  return (
    <div
      className={[
        "flex min-w-0 flex-col items-center justify-center rounded-[13px] border border-solid border-[color:var(--primary)] bg-[var(--primary)] p-[24px] text-center text-[color:var(--on-primary)]",
        "[@media(max-width:1100px)_and_(width>800px)]:p-[22px] [@media(max-width:800px)_and_(width>600px)]:py-[22px]",
        "[@media(max-width:800px)]:grid [@media(max-width:800px)]:grid-cols-[auto_minmax(0,1fr)] [@media(max-width:800px)]:justify-items-start",
        "[@media(max-width:800px)]:gap-x-[18px] [@media(max-width:800px)]:gap-y-[8px] [@media(max-width:800px)]:text-left [@media(max-width:600px)]:p-[20px]",
        themeTransition,
      ].join(" ")}
    >
      <span className="mb-[12px] grid size-[38px] place-items-center rounded-full border border-solid border-current [@media(max-width:800px)]:row-span-2 [@media(max-width:800px)]:mb-0">
        <AppIcon name="check" width="23" height="23" />
      </span>
      <p className="m-0 text-[12px] leading-[1.8] [@media(max-width:800px)]:self-end">Điểm bài làm</p>
      <strong className="mt-[8px] block text-[48px] font-[600] tracking-[-1.5px] leading-[1.3] whitespace-nowrap tabular-nums [@media(max-width:800px)]:mt-0 [@media(max-width:800px)]:text-[42px]">
        {result.raw_score}<span className="text-[20px] font-[400] tracking-[-0.3px]"> / {result.max_score}</span>
      </strong>
      {result.band_score !== null ? (
        <div className={`${bandClassName} flex w-full items-center justify-between gap-[16px]`}>
          <span className="text-left text-[11px] leading-[1.8]">Band tham khảo</span>
          <strong className="text-[26px] font-[600] leading-[1.5] tabular-nums">{result.band_score.toFixed(1)}</strong>
        </div>
      ) : (
        <p className={`${bandClassName} mb-0 text-[10px] leading-[1.9] [@media(max-width:800px)]:w-full`}>
          Bài này không áp dụng quy đổi band.
        </p>
      )}
    </div>
  );
}

function ResultSummary({ result }: { result: Result }) {
  const badgeClassName = [
    "inline-flex rounded-[6px] border border-solid border-[color:var(--border)] bg-[var(--background)] px-[8px] py-[3px]",
    "text-[color:var(--text-muted)] text-[10px] font-[500] leading-[1.7] [@media(max-width:380px)]:px-[6px] [@media(max-width:380px)]:text-[9px]",
    themeTransition,
  ].join(" ");
  const facts = [
    { label: "Hoàn thành lúc", value: dateLabel(result.submitted_at), icon: "history" },
    { label: "Thời gian làm bài", value: durationLabel(result.time_taken_seconds), icon: "clock" },
  ] as const;

  return (
    <section
      aria-labelledby="result-test-title"
      className={[
        cardClassName,
        "grid grid-cols-[minmax(0,1fr)_260px] items-stretch gap-[30px] rounded-[18px] p-[28px]",
        "[@media(max-width:1100px)_and_(width>800px)]:grid-cols-[minmax(0,1fr)_230px] [@media(max-width:800px)]:grid-cols-1",
        "[@media(max-width:1100px)_and_(width>600px)]:gap-[24px] [@media(max-width:1100px)_and_(width>600px)]:p-[24px]",
        "[@media(max-width:600px)]:gap-[22px] [@media(max-width:600px)]:rounded-[14px]",
        "[@media(max-width:600px)_and_(width>380px)]:p-[22px] [@media(max-width:380px)]:p-[18px]",
      ].join(" ")}
    >
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-[14px]">
          <span
            className={[
              "grid size-[56px] shrink-0 place-items-center rounded-[13px] border border-solid border-[color:var(--border)]",
              "bg-[var(--secondary)] text-[color:var(--primary)] [@media(max-width:600px)]:size-[48px]",
              themeTransition,
            ].join(" ")}
          >
            <AppIcon name={result.test.type === "READING" ? "book" : "headphones"} width="29" height="29" />
          </span>
          <div className="flex min-w-0 flex-col gap-[8px]">
            <span className={`[font-family:var(--serif)] text-[25px] font-[700] tracking-[-0.4px] leading-[1.2] [@media(max-width:600px)]:text-[23px] ${themeTransition}`}>
              {skillLabel(result.test.type)}
            </span>
            <div className="flex flex-wrap gap-[6px] [@media(max-width:380px)]:gap-[5px]">
              <span className={badgeClassName}>{modeLabel(result.mode)}</span>
              <span className={badgeClassName}>Phiên bản {result.version_number}</span>
            </div>
          </div>
        </div>
        <h2
          id="result-test-title"
          className="mt-[22px] mb-[12px] text-[clamp(23px,2.4vw,30px)] font-[600] tracking-[-0.6px] leading-[1.5] [overflow-wrap:anywhere] [@media(max-width:600px)]:mt-[20px] [@media(max-width:600px)]:tracking-[-0.4px]"
        >
          {result.test.title}
        </h2>
        <span className={`inline-flex items-center gap-[6px] rounded-[6px] border border-solid border-[color:var(--border)] bg-[var(--secondary)] px-[9px] py-[4px] text-[color:var(--on-secondary)] text-[10px] leading-[1.8] ${themeTransition}`}>
          <AppIcon name="check" width="14" height="14" />{result.status === "AUTO_SUBMITTED" ? "Tự động nộp" : "Đã nộp"}
        </span>
        <dl
          className={[
            "mt-[22px] mb-0 grid grid-cols-2 gap-[16px] border-t border-solid border-[color:var(--border)] pt-[20px]",
            "[@media(max-width:600px)]:mt-[20px] [@media(max-width:600px)]:grid-cols-1 [@media(max-width:600px)]:gap-[18px] [@media(max-width:600px)]:pt-[18px]",
          ].join(" ")}
        >
          {facts.map((fact) => (
            <div key={fact.label} className="flex min-w-0 flex-col gap-[7px]">
              <dt className="flex items-center gap-[7px] text-[color:var(--text-muted)] text-[10px] leading-[1.8]">
                <AppIcon name={fact.icon} width="15" height="15" className="text-[color:var(--primary)]" />{fact.label}
              </dt>
              <dd className="m-0 text-[12px] font-[500] leading-[1.8] [overflow-wrap:anywhere]">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <ScoreCard result={result} />
    </section>
  );
}

function AnswerStats({ result }: { result: Result }) {
  const stats = [
    { label: "Đúng", count: result.correct_count, icon: "check", color: "text-[color:var(--primary)]", iconColors: "bg-[var(--secondary)] text-[color:var(--primary)]" },
    { label: "Sai", count: result.incorrect_count, icon: "close", color: "text-[color:var(--danger)]", iconColors: "bg-[var(--danger-surface)] text-[color:var(--danger)]" },
    { label: "Bỏ trống", count: result.unanswered_count, icon: "questions", color: "text-[color:var(--text)]", iconColors: "bg-[var(--background)] text-[color:var(--text-muted)]" },
  ] as const;

  return (
    <section
      aria-label="Thống kê câu trả lời"
      className="grid grid-cols-3 gap-[20px] [@media(max-width:1100px)_and_(width>600px)]:gap-[16px] [@media(max-width:600px)_and_(width>380px)]:gap-[10px] [@media(max-width:380px)]:gap-[8px]"
    >
      {stats.map((stat) => (
        <div
          key={stat.label}
          className={[
            cardClassName,
            "flex items-center justify-between gap-[18px] rounded-[14px] px-[24px] py-[22px]",
            "[@media(max-width:1100px)]:gap-[12px] [@media(max-width:1100px)_and_(width>600px)]:p-[20px]",
            "[@media(max-width:600px)]:flex-col-reverse [@media(max-width:600px)]:items-start [@media(max-width:600px)]:rounded-[12px]",
            "[@media(max-width:600px)_and_(width>380px)]:px-[14px] [@media(max-width:600px)_and_(width>380px)]:py-[16px]",
            "[@media(max-width:380px)]:px-[11px] [@media(max-width:380px)]:py-[14px]",
          ].join(" ")}
        >
          <dl className="m-0 min-w-0">
            <dt className="text-[color:var(--text-muted)] text-[12px] leading-[1.8] [@media(max-width:600px)]:text-[10px]">{stat.label}</dt>
            <dd className={`mt-[5px] text-[32px] font-[600] leading-[1.4] tabular-nums [@media(max-width:600px)]:text-[27px] ${stat.color}`}>{stat.count}</dd>
          </dl>
          <span
            className={[
              "grid size-[46px] shrink-0 place-items-center rounded-[12px] border border-solid border-[color:var(--border)]",
              "[@media(max-width:1100px)_and_(width>600px)]:size-[40px] [@media(max-width:600px)]:size-[34px] [@media(max-width:600px)]:rounded-[9px]",
              stat.iconColors,
              themeTransition,
            ].join(" ")}
          >
            <AppIcon name={stat.icon} width="23" height="23" className="[@media(max-width:600px)]:size-[19px]" />
          </span>
        </div>
      ))}
    </section>
  );
}

function SectionHeading({ id, title, description }: { id: string; title: string; description: string }) {
  return (
    <div>
      <h2 id={id} className="m-0 text-[20px] font-[600] tracking-[-0.3px] leading-[1.6] [@media(max-width:600px)]:text-[18px]">{title}</h2>
      <p className="mt-[7px] mb-0 text-[color:var(--text-muted)] text-[12px] leading-[1.9] [@media(max-width:600px)]:text-[11px]">{description}</p>
    </div>
  );
}

function SectionResults({ data }: { data: ResultPayload }) {
  return (
    <section
      aria-labelledby="section-results-title"
      className={[
        cardClassName,
        "rounded-[16px] p-[26px] [@media(max-width:600px)]:rounded-[14px]",
        "[@media(max-width:600px)_and_(width>380px)]:p-[20px] [@media(max-width:380px)]:p-[18px]",
      ].join(" ")}
    >
      <div className="mb-[20px] flex items-start justify-between gap-[16px]">
        <SectionHeading id="section-results-title" title="Kết quả theo phần" description="Số câu trả lời đúng trong từng phần của bài làm." />
        <AppIcon name="questions" width="23" height="23" className="mt-[3px] text-[color:var(--primary)] [@media(max-width:600px)]:hidden" />
      </div>
      {data.section_results.length ? (
        <ol className="m-0 grid list-none gap-[12px] p-0">
          {data.section_results.map((section) => (
            <li
              key={section.section_id}
              className={[
                "flex min-w-0 items-center gap-[16px] rounded-[10px] border border-solid border-[color:var(--border)] bg-[var(--background)] px-[18px] py-[17px]",
                "[@media(max-width:600px)]:gap-[12px] [@media(max-width:600px)]:px-[12px] [@media(max-width:600px)]:py-[14px] [@media(max-width:380px)]:flex-wrap",
                themeTransition,
              ].join(" ")}
            >
              <span className={sectionNumberClassName}>{section.order_no}</span>
              <div className="min-w-0 flex-1 [@media(max-width:380px)]:basis-[calc(100%_-_41px)]">
                <span className="text-[color:var(--text-muted)] text-[10px] leading-[1.8]">
                  {data.result.test.type === "READING" ? "Passage" : "Section"} {section.order_no}
                </span>
                <h3 className="mt-[4px] mb-0 text-[13px] font-[500] leading-[1.8] [overflow-wrap:anywhere] [@media(max-width:600px)]:text-[12px]">
                  {section.title || "Phần " + section.order_no}
                </h3>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-[3px] [@media(max-width:380px)]:ml-[41px] [@media(max-width:380px)]:items-start">
                <strong className="text-[color:var(--primary)] text-[22px] font-[600] leading-[1.4] whitespace-nowrap tabular-nums [@media(max-width:600px)]:text-[20px]">
                  {section.correct_count}<span className="text-[color:var(--text-muted)] text-[14px] font-[400] [@media(max-width:600px)]:text-[12px]"> / {section.max_score}</span>
                </strong>
                <span className="text-[color:var(--text-muted)] text-[9px] leading-[1.8] [@media(max-width:600px)]:text-[8px]">Câu đúng</span>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="m-0 text-[color:var(--text-muted)] text-[12px] leading-[1.9]">Chưa có thống kê chi tiết theo phần.</p>
      )}
    </section>
  );
}

function ResultActions({ result, canRetry, review, onToggle }: {
  result: Result;
  canRetry: boolean;
  review: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className={[
        cardClassName,
        "flex flex-wrap items-center justify-between gap-[16px] rounded-[12px] px-[20px] py-[18px]",
        "[@media(max-width:600px)]:flex-col [@media(max-width:600px)]:items-stretch [@media(max-width:600px)]:gap-[12px] [@media(max-width:600px)]:p-[16px]",
      ].join(" ")}
    >
      <button
        type="button"
        className={[
          actionClassName,
          "border-[color:var(--primary)] bg-[var(--primary)] px-[18px] text-[color:var(--on-primary)] text-[12px]! font-[600]!",
          "[&:hover]:border-[color:var(--primary-hover)] [&:hover]:bg-[var(--primary-hover)]",
        ].join(" ")}
        aria-expanded={review}
        aria-controls="review-content"
        onClick={onToggle}
      >
        <AppIcon name="book" width="18" height="18" />{review ? "Thu gọn bài làm" : "Xem lại bài"}
      </button>
      <div className="flex flex-wrap gap-[12px] [@media(max-width:600px)]:gap-[10px] [@media(max-width:380px)]:flex-col">
        {canRetry && (
          <Link className={secondaryActionClassName} href={`/student/tests/${result.test.id}?mode=${result.mode}`}>
            <AppIcon name="replay" width="17" height="17" />Làm lại
          </Link>
        )}
        <Link className={secondaryActionClassName} href="/student/tests">
          Về thư viện<AppIcon name="arrow" width="17" height="17" />
        </Link>
      </div>
    </div>
  );
}

// QuestionCard also forwards its classNames to Markdown for the question prompt.
const markdownBase = [
  "[overflow-wrap:anywhere] [&_p]:mt-0 [&_p:last-child]:mb-0",
  "[&_h3]:my-[10px] [&_h3]:text-[17px] [&_h3]:font-[600] [&_h3]:leading-[1.7]",
  "[&_ul]:my-[10px] [&_ul]:list-disc [&_ul]:pl-[22px] [&_li]:mb-[5px]",
  "[&_a]:text-[color:var(--brand-accent)]! [&_a]:underline! [&_a]:underline-offset-[3px]",
  "[&_code]:rounded-[4px] [&_code]:border [&_code]:border-solid [&_code]:border-[color:var(--border)] [&_code]:bg-[var(--surface-hover)]",
  "[&_code]:px-[5px] [&_code]:py-[2px] [&_code]:text-[color:var(--text)] [&_code]:text-[0.9em]",
].join(" ");

const markdownClasses = {
  markdown: `${markdownBase} [font-size:inherit] [&_p]:mb-[10px] [&_p]:leading-[1.8]`,
  passageText: `${markdownBase} text-[color:var(--text)] text-[15px] leading-[1.95] [&_p]:mb-[22px] [@media(max-width:600px)]:text-[14px]`,
  passageParagraph: "flex items-start gap-[11px] [&>p]:min-w-0 [&>p]:flex-1",
  paragraphLetter: "mt-[3px] grid size-[24px] shrink-0 place-items-center rounded-[5px] bg-[var(--secondary)] text-[color:var(--on-secondary)] text-[11px] font-[600] leading-[1.7]",
  tableScroll: "my-[12px] w-full overflow-x-auto",
  contentTable: [
    "w-full border-collapse text-[color:var(--text)] text-[12px] leading-[1.8]",
    "[&_tr>*]:border [&_tr>*]:border-solid [&_tr>*]:border-[color:var(--control-border)] [&_tr>*]:p-[10px] [&_tr>*]:text-left [&_tr>*]:align-top",
    "[&_td]:bg-[var(--surface)] [&_th]:bg-[var(--surface-hover)] [&_th]:font-[600]",
    "motion-safe:[[data-theme-ready=true]_&]:[&_tr>*]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]",
  ].join(" "),
};

const choicesClassName = "mt-[16px] grid gap-[8px]";
const questionClasses = {
  ...markdownClasses,
  questionCard: `${cardClassName} m-0 rounded-[10px] p-[18px] [@media(max-width:600px)]:p-[16px]`,
  srOnly: "sr-only",
  questionHeading: "grid grid-cols-[auto_minmax(0,1fr)] items-start gap-[10px]",
  questionNumber: `grid min-h-[28px] min-w-[28px] place-items-center rounded-[6px] bg-[var(--secondary)] px-[5px] py-[3px] text-[color:var(--on-secondary)] text-[11px] font-[600] leading-[1.7] whitespace-nowrap ${themeTransition}`,
  questionPrompt: "min-w-0 pt-[2px] text-[13px] font-[500] leading-[1.8] [@media(max-width:600px)]:text-[12px]",
  flagButton: "hidden",
  questionActions: "hidden",
  textAnswer: [
    "mt-[16px] ml-[38px] flex min-w-0 flex-col items-start gap-[8px] [@media(max-width:380px)]:ml-0",
    "[&>input]:min-h-[44px] [&>input]:w-full [&>input]:min-w-0 [&>input]:rounded-[7px] [&>input]:border [&>input]:border-solid [&>input]:border-[color:var(--control-border)]",
    "[&>input]:bg-[var(--background)] [&>input]:px-[12px] [&>input]:py-[10px] [&>input]:text-[color:var(--text)] [&>input]:text-[13px]! [&>input]:leading-[1.8]!",
    "[&>input]:[-webkit-text-fill-color:var(--text)] [&>input]:opacity-100 [&>input::placeholder]:text-[color:var(--text-muted)]",
    "[&>input::placeholder]:[-webkit-text-fill-color:var(--text-muted)] [&>input::placeholder]:opacity-100",
    "motion-safe:[[data-theme-ready=true]_&]:[&>input]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]",
  ].join(" "),
  inputInvalid: "border-[color:var(--danger)]! bg-[var(--danger-surface)]!",
  wordCount: "text-[color:var(--text-muted)] text-[10px] leading-[1.8]",
  dangerText: "text-[color:var(--danger)] text-[10px] leading-[1.8]",
  matchingSelect: [
    "mt-[16px] ml-[38px] min-h-[44px] w-[calc(100%_-_38px)] min-w-0 rounded-[7px] border border-solid border-[color:var(--control-border)]",
    "bg-[var(--background)] px-[12px] py-[10px] text-[color:var(--text)] text-[12px]! leading-[1.8]! opacity-100 [-webkit-text-fill-color:var(--text)]",
    "[@media(max-width:380px)]:ml-0 [@media(max-width:380px)]:w-full",
    themeTransition,
  ].join(" "),
  answerChoices: choicesClassName,
  booleanChoices: choicesClassName,
  choiceLabel: [
    "flex min-w-0 items-start gap-[9px] rounded-[7px] border border-solid border-[color:var(--border)] bg-[var(--background)] px-[12px] py-[10px]",
    "text-[color:var(--text-muted)] text-[12px] leading-[1.8] [&>span]:min-w-0 [&>span]:[overflow-wrap:anywhere]",
    "[&>input]:mt-[3px] [&>input]:size-[16px] [&>input]:shrink-0 [&>input]:accent-[var(--primary)]",
    themeTransition,
  ].join(" "),
  choiceSelected: "border-[color:var(--primary)]! bg-[var(--secondary)]! text-[color:var(--on-secondary)]! [&>input]:opacity-100",
};

function AnswerReview({ answer }: { answer: ReviewAnswer }) {
  const unanswered = answer.your_answer === null;
  const partial = answer.score !== null && answer.score > 0;
  const status = answer.is_correct ? "Đúng" : unanswered ? "Bỏ trống" : partial ? "Đúng một phần" : "Sai";
  const icon = answer.is_correct ? "check" : unanswered ? "questions" : partial ? "info" : "close";
  const statusColors = answer.is_correct
    ? "border-[color:var(--primary)] bg-[var(--secondary)] text-[color:var(--on-secondary)]"
    : !unanswered && answer.score === 0
      ? "border-[color:var(--danger)] bg-[var(--danger-surface)] text-[color:var(--danger)]"
      : "border-[color:var(--border)] bg-[var(--surface)] text-[color:var(--text-muted)]";

  return (
    <div
      className={[
        "mt-[10px] rounded-[10px] border border-solid border-[color:var(--border)] bg-[var(--background)] px-[18px] py-[16px] text-[12px] leading-[1.9]",
        "[@media(max-width:600px)]:px-[16px] [@media(max-width:600px)]:py-[14px]",
        themeTransition,
      ].join(" ")}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-[12px] gap-y-[8px]">
        <span className={`inline-flex items-center gap-[6px] rounded-[5px] border border-solid px-[8px] py-[4px] text-[10px] font-[500] leading-[1.8] ${statusColors} ${themeTransition}`}>
          <AppIcon name={icon} width="15" height="15" />{status}
        </span>
        <span className="text-[color:var(--text-muted)] text-[10px] leading-[1.8]">
          Điểm: <strong className="text-[color:var(--text)] font-[500]">{answer.score} / {answer.marks}</strong>
        </span>
      </div>
      <p className="mt-[12px] mb-0 [overflow-wrap:anywhere]">
        <strong className="font-[600]">Đáp án:</strong> {answerLabel(answer.correct_answer)}
      </p>
      {answer.explanation && (
        <div className="mt-[14px] border-t border-solid border-[color:var(--border)] pt-[12px] text-[color:var(--text-muted)]">
          <h4 className="m-0 mb-[7px] text-[color:var(--text)] text-[12px] font-[600] leading-[1.8]">Lời giải</h4>
          <Markdown text={answer.explanation} classNames={markdownClasses} />
        </div>
      )}
    </div>
  );
}

function ReviewGroup({ group, answers, answersVisible }: {
  group: StudentGroup;
  answers: ReadonlyMap<string, ReviewAnswer>;
  answersVisible: boolean;
}) {
  const matching = group.questions.some((question) => question.type.startsWith("MATCHING_"));

  return (
    <div className="mb-[24px] min-w-0 last:mb-0">
      <div
        className={[
          "mb-[16px] rounded-[10px] border border-solid border-[color:var(--border)] bg-[var(--secondary)] p-[18px] text-[color:var(--on-secondary)] text-[12px] leading-[1.9]",
          "empty:hidden [&>div+div]:mt-[10px] [@media(max-width:600px)]:p-[15px]",
          themeTransition,
        ].join(" ")}
      >
        <Markdown text={group.instruction} classNames={markdownClasses} />
        <Markdown text={group.content} classNames={markdownClasses} />
        {group.options && matching && (
          <ul className="mt-[14px] mb-0 grid list-none gap-[7px] p-0">
            {group.options.map((option) => (
              <li key={option.key} className="flex min-w-0 items-baseline gap-[10px] rounded-[6px] border border-solid border-[color:var(--border)] bg-[var(--surface)] px-[10px] py-[9px] text-[color:var(--text)] text-[11px] leading-[1.8]">
                <strong className="min-w-[20px] text-[color:var(--primary)]">{option.key}</strong>
                <span className="min-w-0 [overflow-wrap:anywhere]">{option.text}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {group.image && (
        <Image
          src={group.image.url}
          className="mx-auto mt-[12px] mb-[20px] block h-auto max-h-[460px] w-auto max-w-full rounded-[9px] border border-solid border-[color:var(--border)] object-contain"
          alt="Hình minh họa của nhóm câu hỏi"
          width={0}
          height={0}
          unoptimized
          loading="eager"
        />
      )}
      {group.questions.map((question) => {
        const answer = answers.get(question.id);
        return (
          <div key={question.id} className="mb-[18px] last:mb-0">
            <QuestionCard
              question={question}
              value={(answer?.your_answer as AnswerValue | undefined) ?? null}
              classNames={questionClasses}
              flagged={false}
              current={false}
              disabled
              onChange={() => {}}
              onFlag={() => {}}
              onFocus={() => {}}
            />
            {answersVisible && answer && <AnswerReview answer={answer} />}
          </div>
        );
      })}
    </div>
  );
}

function ReviewSection({ section, result, answers }: {
  section: StudentSection;
  result: Result;
  answers: ReadonlyMap<string, ReviewAnswer>;
}) {
  const reading = result.test.type === "READING";
  const split = reading && Boolean(section.content);
  const titleId = `review-section-${section.id}`;

  return (
    <section
      aria-labelledby={titleId}
      className={[
        cardClassName,
        "rounded-[16px] p-[24px] [@media(max-width:600px)]:rounded-[14px]",
        "[@media(max-width:600px)_and_(width>380px)]:p-[18px] [@media(max-width:380px)]:p-[16px]",
      ].join(" ")}
    >
      <div
        className={[
          "mb-[24px] flex min-w-0 items-center gap-[12px] border-b border-solid border-[color:var(--border)] pb-[20px]",
          "[@media(max-width:600px)]:mb-[20px] [@media(max-width:600px)]:flex-wrap [@media(max-width:600px)]:gap-[10px] [@media(max-width:600px)]:pb-[16px]",
        ].join(" ")}
      >
        <span className={sectionNumberClassName}>{section.order_no}</span>
        <div className="min-w-0 flex-1">
          <span className="text-[color:var(--primary)] text-[9px] font-[500] tracking-[1.2px] leading-[1.8]">
            {reading ? "PASSAGE" : "SECTION"} {section.order_no}
          </span>
          <h3 id={titleId} className="mt-[5px] mb-0 text-[19px] font-[600] tracking-[-0.3px] leading-[1.6] [overflow-wrap:anywhere] [@media(max-width:600px)]:text-[17px]">
            {section.title || "Phần " + section.order_no}
          </h3>
        </div>
        {section.numbers && (
          <span className="shrink-0 rounded-[6px] border border-solid border-[color:var(--border)] bg-[var(--background)] px-[9px] py-[4px] text-[color:var(--text-muted)] text-[10px] leading-[1.8] whitespace-nowrap [@media(max-width:600px)]:ml-[39px] [@media(max-width:600px)]:text-[9px]">
            Câu {section.numbers[0]}–{section.numbers[1]}
          </span>
        )}
      </div>
      <div className={split ? "grid min-w-0 grid-cols-2 items-start gap-[24px] [@media(max-width:1100px)]:grid-cols-1" : "mx-auto w-[min(850px,100%)]"}>
        {(section.content || section.instruction) && (
          <div
            tabIndex={split ? 0 : undefined}
            role="region"
            aria-label={reading ? "Bài đọc xem lại" : "Nội dung phần nghe"}
            className={[
              "rounded-[10px] border border-solid border-[color:var(--border)] bg-[var(--background)] p-[20px] [@media(max-width:600px)]:p-[16px]",
              split
                ? "min-w-0 overscroll-y-contain [scrollbar-width:thin] [scrollbar-color:var(--control-border)_var(--background)] [@media(width>1100px)]:sticky [@media(width>1100px)]:top-[24px] [@media(width>1100px)]:max-h-[75svh] [@media(width>1100px)]:overflow-y-auto focus-visible:[outline:3px_solid_var(--brand-accent)] focus-visible:[outline-offset:4px]"
                : "mb-[24px]",
              themeTransition,
            ].join(" ")}
          >
            <div className="mb-[20px] border-b border-solid border-[color:var(--border)] pb-[18px] text-[color:var(--text-muted)] text-[12px] leading-[1.9] italic empty:hidden">
              <Markdown text={section.instruction} classNames={markdownClasses} />
            </div>
            <Markdown text={section.content} passage classNames={markdownClasses} />
          </div>
        )}
        <div className="min-w-0">
          {section.question_groups.map((group) => (
            <ReviewGroup key={group.id} group={group} answers={answers} answersVisible={result.answers_visible} />
          ))}
        </div>
      </div>
    </section>
  );
}

function ReviewHeading({ sections, sectionId, onChange }: {
  sections: ResultPayload["section_results"];
  sectionId: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex min-w-0 items-end justify-between gap-[22px] [@media(max-width:800px)]:flex-col [@media(max-width:800px)]:items-start [@media(max-width:800px)]:gap-[16px]">
      <SectionHeading id="review-title" title="Xem lại bài làm" description="Câu trả lời được giữ nguyên như khi bạn nộp bài." />
      <label className="flex min-w-0 flex-col gap-[6px] text-[color:var(--text-muted)] text-[10px] leading-[1.8] [@media(max-width:800px)]:w-full">
        <span>Phần xem lại</span>
        <select
          className={[
            "min-h-[44px] w-[240px] max-w-full rounded-[8px] border border-solid border-[color:var(--control-border)] bg-[var(--surface)] px-[12px] py-[10px]",
            "text-[color:var(--text)] text-[12px]! leading-[1.8]! [&:hover]:border-[color:var(--brand-accent)] [@media(max-width:800px)]:w-full",
            "focus-visible:[outline:3px_solid_var(--brand-accent)] focus-visible:[outline-offset:5px]",
            themeTransition,
          ].join(" ")}
          value={sectionId}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Tất cả phần</option>
          {sections.map((section) => (
            <option key={section.section_id} value={section.section_id}>{section.title || "Phần " + section.order_no}</option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function ResultPage({ attemptId }: { attemptId: string }) {
  const { user, logout } = useStudent();
  const resource = useResource<ResultPayload>("/api/attempts/" + encodeURIComponent(attemptId) + "/result");
  const [review, setReview] = useState(false);
  const [sectionId, setSectionId] = useState("");
  const result = resource.data?.result;
  const content = useResource<AttemptPayload>(review ? "/api/attempts/" + attemptId : null);
  const detail = useResource<TestDetail>(result ? "/api/tests/" + result.test.id : null);
  const retryMode = detail.data?.modes.find((mode) => mode.mode === result?.mode);
  const canRetry = Boolean(retryMode && retryMode.attempts_remaining !== 0);
  const answerMap = new Map(resource.data?.answers.map((answer) => [answer.question_id, answer]) ?? []);
  const reviewSections = content.data?.sections?.filter((section) => !sectionId || section.id === sectionId) ?? [];

  return (
    <StudentThemeShell user={user} onLogout={logout}>
      <div className="flex min-w-0 flex-col gap-[26px] text-[color:var(--text)] [@media(max-width:600px)]:gap-[22px] [&_svg]:shrink-0">
        <nav aria-label="Đường dẫn">
          <ol className="m-0 flex list-none flex-wrap items-center gap-[10px] p-0 text-[color:var(--text-muted)] text-[12px] leading-[1.8] [@media(max-width:600px)]:text-[11px]">
            <li className="flex items-center">
              <Link href="/student/history" className={`${linkClassName} min-h-[32px]`}>
                <AppIcon name="history" width="16" height="16" />Lịch sử làm bài
              </Link>
            </li>
            <li className="flex items-center gap-[10px]">
              <span aria-hidden="true">/</span><span aria-current="page">Kết quả</span>
            </li>
          </ol>
        </nav>

        {resource.loading ? (
          <StudentThemeStatus loading headingAs="h1" title="Đang tải kết quả…" description="Đang tổng hợp điểm và câu trả lời của bạn." />
        ) : resource.error ? (
          <StudentThemeStatus error headingAs="h1" title="Kết quả chưa sẵn sàng" description={resource.error.message} onRetry={resource.reload} />
        ) : !result || !resource.data ? (
          <StudentThemeStatus headingAs="h1" title="Chưa có kết quả bài làm" description="Bạn có thể trở về lịch sử để xem các lần làm bài khác.">
            <Link href="/student/history" className={`${linkClassName} min-h-[36px] justify-center text-[12px] font-[500] leading-[1.8]`}>Về lịch sử làm bài<AppIcon name="arrow" width="16" height="16" /></Link>
          </StudentThemeStatus>
        ) : (
          <>
            <div className="flex flex-col items-start gap-[10px]">
              <span className="text-[color:var(--primary)] text-[10px] font-[500] tracking-[1.6px] leading-[1.8] [@media(max-width:600px)]:text-[9px] [@media(max-width:600px)]:tracking-[1.2px]">
                READING &amp; LISTENING PRACTICE
              </span>
              <h1 className="m-0 text-[clamp(28px,3.2vw,38px)] font-[700] tracking-[-0.8px] leading-[1.45] [@media(max-width:600px)]:tracking-[-0.5px]">
                Kết quả bài làm
              </h1>
              <p className="m-0 text-[color:var(--text-muted)] text-[13px] leading-[1.9] [@media(max-width:600px)]:text-[12px]">
                Xem tổng kết và đối chiếu câu trả lời để chuẩn bị cho lần luyện tập tiếp theo.
              </p>
            </div>

            <ResultSummary result={result} />
            <AnswerStats result={result} />
            <SectionResults data={resource.data} />

            {!result.answers_visible && (
              <div
                role="status"
                className={[
                  "flex min-w-0 items-start gap-[12px] rounded-[12px] border border-solid border-[color:var(--border)] bg-[var(--secondary)] px-[20px] py-[17px] text-[color:var(--on-secondary)]",
                  "[@media(max-width:600px)]:gap-[10px] [@media(max-width:600px)]:px-[16px] [@media(max-width:600px)]:py-[15px]",
                  themeTransition,
                ].join(" ")}
              >
                <AppIcon name="shield" width="20" height="20" className="mt-[2px]" />
                <p className="m-0 text-[12px] leading-[1.9] [overflow-wrap:anywhere] [@media(max-width:600px)]:text-[11px]">
                  Đề này không mở đáp án và lời giải. Bạn vẫn có thể xem lại câu trả lời của mình.
                </p>
              </div>
            )}

            <ResultActions result={result} canRetry={canRetry} review={review} onToggle={() => setReview(!review)} />

            <section
              id="review-content"
              className="flex min-w-0 flex-col gap-[24px] pt-[4px] [&[hidden]]:hidden [@media(max-width:600px)]:gap-[20px]"
              hidden={!review}
              aria-labelledby="review-title"
            >
              {review && (
                <>
                  <ReviewHeading sections={resource.data.section_results} sectionId={sectionId} onChange={setSectionId} />
                  {content.loading ? (
                    <StudentThemeStatus loading title="Đang tải bài làm…" />
                  ) : content.error ? (
                    <StudentThemeStatus error title="Chưa thể tải nội dung bài" description={content.error.message} onRetry={content.reload} />
                  ) : !reviewSections.length ? (
                    <StudentThemeStatus title="Chưa có nội dung xem lại" description="Nội dung của phần này hiện chưa sẵn sàng." onRetry={content.reload} />
                  ) : reviewSections.map((section) => (
                    <ReviewSection key={section.id} section={section} result={result} answers={answerMap} />
                  ))}
                </>
              )}
            </section>
          </>
        )}
      </div>
    </StudentThemeShell>
  );
}
