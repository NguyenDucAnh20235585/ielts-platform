"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useResource } from "../state/use-resource";
import { useStudent } from "../state/student-context";
import { StudentThemeShell, StudentThemeStatus } from "../components/student-theme-shell";
import { AppIcon } from "@/frontend/components/ui/icons";
import { answerLabel } from "../format";
import { QuestionCard } from "../components/question-card";
import { Markdown } from "../components/markdown";
import type { AnswerValue, AttemptPayload, ResultPayload, TestDetail } from "../types";
import s from "./result.module.css";

export function ResultPage({ attemptId }: { attemptId: string }) {
  const { user, logout } = useStudent();
  const resource = useResource<ResultPayload>("/api/attempts/" + encodeURIComponent(attemptId) + "/result");
  const [review, setReview] = useState(false);
  const [sectionId, setSectionId] = useState("");
  const result = resource.data?.result;
  const content = useResource<AttemptPayload>(review ? "/api/attempts/" + attemptId : null);
  const detail = useResource<TestDetail>(result ? "/api/tests/" + result.test.id : null);
  const retryMode = detail.data?.modes.find((mode) => mode.mode === result?.mode);
  const canRetry = retryMode && retryMode.attempts_remaining !== 0;
  const answerMap = new Map(resource.data?.answers.map((answer) => [answer.question_id, answer]) ?? []);
  const reviewSections = content.data?.sections?.filter((section) => !sectionId || section.id === sectionId) ?? [];

  return (
    <StudentThemeShell user={user} onLogout={logout}>
      <div className={s.result} data-quiet-result="true">
        <div className="mx-auto w-full max-w-[780px]">
          <Link
            href="/student/history"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-solid border-[color:var(--control-border)] px-4 py-2 text-[14px] font-medium leading-[1.5] text-[color:var(--text)] hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-[color:var(--primary)]"
          >
            <AppIcon name="back" width="16" height="16" />
            Lịch sử làm bài
          </Link>
        </div>

        {resource.loading ? (
          <StudentThemeStatus loading headingAs="h1" title="Đang tải kết quả…" description="Đang tổng hợp điểm và câu trả lời của bạn." />
        ) : resource.error ? (
          <StudentThemeStatus error headingAs="h1" title="Kết quả chưa sẵn sàng" description={resource.error.message} onRetry={resource.reload} />
        ) : !result || !resource.data ? (
          <StudentThemeStatus headingAs="h1" title="Chưa có kết quả bài làm" description="Bạn có thể trở về lịch sử để xem các lần làm bài khác.">
            <Link href="/student/history" className={s.textLink}>Về lịch sử làm bài<AppIcon name="arrow" width="16" height="16" /></Link>
          </StudentThemeStatus>
        ) : (
          <>
            <div className="mx-auto flex w-full max-w-[780px] min-w-0 flex-col gap-5">

              <h1
                className="m-0 text-[clamp(22px,2.5vw,26px)] font-semibold leading-[1.4] text-[color:var(--text)] [overflow-wrap:anywhere]"
              >
                {result.test.title}
              </h1>

              <section
                aria-label="Kết quả bài làm"
                className="flex flex-col items-center gap-4 py-2"
              >
                <dl className="m-0 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 sm:gap-x-12">

                  <div className="flex flex-col items-center gap-1">
                    <dt className="text-[13px] text-[color:var(--text-muted)]">
                      Điểm bài làm
                    </dt>

                    <dd className="m-0 flex items-baseline gap-1 tabular-nums">
                      <strong className="text-[48px] font-semibold leading-[1.2]">
                        {result.raw_score}
                      </strong>

                      <span className="text-[20px] text-[color:var(--text-muted)]">
                        /{result.max_score}
                      </span>
                    </dd>
                  </div>

                  {result.band_score !== null && (
                    <div className="flex flex-col items-center gap-1 border-l border-solid border-[color:var(--border)] pl-8 sm:pl-12">

                      <dt className="text-[13px] text-[color:var(--text-muted)]">
                        Band tham khảo
                      </dt>

                      <dd className="m-0 text-[48px] font-semibold leading-[1.2] tabular-nums">
                        {result.band_score.toFixed(1)}
                      </dd>
                    </div>
                  )}
                </dl>

                {result.band_score === null && (
                  <p className="m-0 text-center text-[12px] text-[color:var(--text-muted)]">
                    Bài này không áp dụng quy đổi band.
                  </p>
                )}

                <div
                  aria-label="Thống kê câu trả lời"
                  className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-[14px] font-medium tabular-nums"
                >
                  <span className="text-[color:var(--primary)]">
                    {result.correct_count} đúng
                  </span>

                  <span className="text-[color:var(--danger)]">
                    {result.incorrect_count} sai
                  </span>

                  <span className="text-[color:var(--text-muted)]">
                    {result.unanswered_count} bỏ trống
                  </span>
                </div>
              </section>

              {resource.data.section_results.length > 0 && (
                <section
                  aria-label="Kết quả theo phần"
                  className="border-y border-solid border-[color:var(--border)] py-3"
                >
                  <ol className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-4 p-0 sm:grid-cols-[repeat(auto-fit,minmax(100px,1fr))]">

                    {resource.data.section_results.map((section) => (
                      <li
                        key={section.section_id}
                        className="flex min-w-0 flex-col items-center gap-1 py-2 text-center"
                      >
                        <span className="text-[13px] text-[color:var(--text-muted)]">
                          {result.test.type === "READING"
                            ? "Passage"
                            : "Section"}{" "}
                          {section.order_no}
                        </span>

                        <strong className="text-[22px] font-semibold leading-[1.4] tabular-nums">
                          {section.correct_count}
                          <span className="text-[16px] font-normal text-[color:var(--text-muted)]">
                            /{section.max_score}
                          </span>
                        </strong>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {!result.answers_visible && (
                <p
                  role="status"
                  className="m-0 text-center text-[13px] leading-[1.7] text-[color:var(--text-muted)]"
                >
                  Đề này không mở đáp án và lời giải. Bạn vẫn có thể xem lại câu trả lời của mình.
                </p>
              )}

              <div className="flex flex-col gap-3">

                <button
                  type="button"
                  aria-expanded={review}
                  aria-controls="review-content"
                  onClick={() => setReview(!review)}
                  className="inline-flex min-h-[52px] w-full items-center justify-center gap-3 rounded-lg border border-solid border-[color:var(--primary)] bg-[var(--primary)] px-5 py-3 text-[15px] font-semibold text-[color:var(--on-primary)] hover:bg-[var(--primary-hover)]"
                >
                  <AppIcon name="book" width="20" height="20" />

                  {review
                    ? "Thu gọn bài làm"
                    : "Xem lại bài"}

                  <AppIcon
                    name="arrow"
                    width="18"
                    height="18"
                  />
                </button>

                <div className="flex flex-wrap gap-3">

                  {canRetry && (
                    <Link
                      href={"/student/tests/" + result.test.id + "?mode=" + result.mode}
                      className="inline-flex min-h-[46px] min-w-0 flex-1 items-center justify-center gap-2 rounded-lg border border-solid border-[color:var(--control-border)] px-4 py-3 text-[14px] font-medium hover:bg-[var(--surface-hover)]"
                    >
                      <AppIcon
                        name="replay"
                        width="17"
                        height="17"
                      />
                      Làm lại
                    </Link>
                  )}

                  <Link
                    href="/student/tests"
                    className="inline-flex min-h-[46px] min-w-0 flex-1 items-center justify-center gap-2 rounded-lg border border-solid border-[color:var(--control-border)] px-4 py-3 text-[14px] font-medium hover:bg-[var(--surface-hover)]"
                  >
                    Về thư viện
                  </Link>
                </div>
              </div>
            </div>

            <section id="review-content" className={s.reviewSection} hidden={!review} aria-labelledby="review-title">
              {review && <>
                <div className={s.reviewHeading}>
                  <div><h2 id="review-title">Xem lại bài làm</h2><p>Câu trả lời được giữ nguyên như khi bạn nộp bài.</p></div>
                  <label className={s.reviewFilter}><span>Phần xem lại</span><select value={sectionId} onChange={(event) => setSectionId(event.target.value)}>
                    <option value="">Tất cả phần</option>
                    {resource.data.section_results.map((section) => <option key={section.section_id} value={section.section_id}>{section.title || "Phần " + section.order_no}</option>)}
                  </select></label>
                </div>
                {content.loading ? (
                  <StudentThemeStatus loading title="Đang tải bài làm…" />
                ) : content.error ? (
                  <StudentThemeStatus error title="Chưa thể tải nội dung bài" description={content.error.message} onRetry={content.reload} />
                ) : !reviewSections.length ? (
                  <StudentThemeStatus title="Chưa có nội dung xem lại" description="Nội dung của phần này hiện chưa sẵn sàng." onRetry={content.reload} />
                ) : reviewSections.map((section) => (
                  <section key={section.id} className={s.reviewBlock} aria-labelledby={"review-section-" + section.id}>
                    <div className={s.reviewBlockHeading}>
                      <span className={s.sectionNumber}>{section.order_no}</span>
                      <div><span className={s.eyebrow}>{result.test.type === "READING" ? "PASSAGE" : "SECTION"} {section.order_no}</span><h3 id={"review-section-" + section.id}>{section.title || "Phần " + section.order_no}</h3></div>
                      {section.numbers && <span className={s.questionRange}>Câu {section.numbers[0]}–{section.numbers[1]}</span>}
                    </div>
                    <div className={result.test.type === "READING" && section.content ? s.reviewSplit : s.reviewSingle}>
                      {(section.content || section.instruction) && <div className={result.test.type === "READING" && section.content ? s.reviewPassage : s.reviewContext} tabIndex={result.test.type === "READING" && section.content ? 0 : undefined} role="region" aria-label={result.test.type === "READING" ? "Bài đọc xem lại" : "Nội dung phần nghe"}>
                        <div className={s.passageInstruction}><Markdown text={section.instruction} classNames={s} /></div>
                        <Markdown text={section.content} passage classNames={s} />
                      </div>}
                      <div className={s.reviewQuestions}>
                        {section.question_groups.map((group) => (
                          <div key={group.id} className={s.questionGroup}>
                            <div className={s.groupInstruction}>
                              <Markdown text={group.instruction} classNames={s} /><Markdown text={group.content} classNames={s} />
                              {group.options && group.questions.some((question) => question.type.startsWith("MATCHING_")) && <ul className={s.optionBank}>{group.options.map((option) => <li key={option.key}><strong>{option.key}</strong><span>{option.text}</span></li>)}</ul>}
                            </div>
                            {group.image && <Image src={group.image.url} className={s.questionImage} alt="Hình minh họa của nhóm câu hỏi" width={0} height={0} unoptimized loading="eager" style={{ width: "auto", height: "auto" }} />}
                            {group.questions.map((question) => {
                              const answer = answerMap.get(question.id);
                              const status = !answer ? "" : answer.is_correct ? "Đúng" : answer.your_answer === null ? "Bỏ trống" : answer.score !== null && answer.score > 0 ? "Đúng một phần" : "Sai";
                              return (
                                <div key={question.id} className={s.reviewQuestion}>
                                  <QuestionCard question={question} value={(answer?.your_answer as AnswerValue | undefined) ?? null} classNames={s} flagged={false} current={false} disabled onChange={() => {}} onFlag={() => {}} onFocus={() => {}} />
                                  {result.answers_visible && answer && (
                                    <div className={`${s.answerReview} ${answer.is_correct ? s.correctReview : answer.your_answer !== null && answer.score === 0 ? s.incorrectReview : ""}`}>
                                      <div className={s.answerReviewHeading}><span className={s.answerStatus}><AppIcon name={answer.is_correct ? "check" : answer.your_answer === null ? "questions" : answer.score !== null && answer.score > 0 ? "info" : "close"} width="15" height="15" />{status}</span><span className={s.answerScore}>Điểm: <strong>{answer.score} / {answer.marks}</strong></span></div>
                                      <p className={s.correctAnswer}><strong>Đáp án:</strong> {answerLabel(answer.correct_answer)}</p>
                                      {answer.explanation && <div className={s.explanation}><h4>Lời giải</h4><Markdown text={answer.explanation} classNames={s} /></div>}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                ))}
              </>}
            </section>
          </>
        )}
      </div>
    </StudentThemeShell>
  );
}
