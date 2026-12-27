"use client";

import { countWordsAndNumbers, withinWordLimit } from "@/shared/grading/word-limit";
import type { AnswerValue, StudentQuestion } from "../types";
import { AppIcon } from "@/frontend/components/ui/icons";
import { Markdown } from "./markdown";
import defaultStyles from "../student.module.css";
import workspaceStyles from "./question-card.workspace.module.css";
import { ReviewFeedback, ReviewInlineStatus } from "./review-feedback";
import {
  reviewCorrectKeys,
  reviewVerdict,
  type ReviewContext
} from "./review-model";

export function QuestionCard({ question, value, flagged, current, disabled, onChange, onFlag, onFocus, classNames = defaultStyles, workspaceVariant, review }: {
  question: StudentQuestion; value: AnswerValue | undefined; flagged: boolean; current: boolean; disabled: boolean;
  onChange: (value: AnswerValue) => void; onFlag: () => void; onFocus: () => void;
  classNames?: Record<string, string>;
  workspaceVariant?: "reading" | "listening";
  review?: ReviewContext;
}) {
  const s: Record<string, string> = workspaceVariant ? {
    ...workspaceStyles,

    questionCurrent: workspaceVariant === "reading" ? "" : workspaceStyles.questionCurrent,

    questionCard: (workspaceVariant === "reading"
      ? "min-w-0 mt-0 mx-0 mb-[2px] px-0 border-0 border-b border-solid border-[color:var(--border)] rounded-none bg-transparent " +
        (question.type === "TRUE_FALSE_NOT_GIVEN" ||
         question.type === "YES_NO_NOT_GIVEN"
          ? "py-[8px]"
          : "py-[var(--reading-question-gap,12px)]")
      : "min-w-0 mt-0 mx-0 mb-[16px] p-[20px] border border-solid border-[color:var(--border)] rounded-[12px] bg-[var(--surface)] [@media(max-width:1200px)_and_(width>767px)]:p-[17px] [@media(max-width:767px)_and_(width>380px)]:p-[16px] [@media(max-width:380px)]:p-[14px]"),

    questionNumber: (workspaceVariant === "reading"
      ? "grid min-h-[28px] shrink-0 place-items-center font-[600] leading-[1.5] whitespace-nowrap min-w-[24px] px-[3px] py-[2px] rounded-[3px] text-[length:var(--question-font-size,15px)] bg-transparent text-[color:var(--text)]"
      : "grid min-h-[28px] shrink-0 place-items-center font-[600] leading-[1.5] whitespace-nowrap min-w-[28px] px-[5px] py-[3px] rounded-[6px] text-[length:var(--question-font-size)] bg-[var(--secondary)] text-[color:var(--on-secondary)]"),

    currentQuestionNumber: (workspaceVariant === "reading"
      ? "grid min-h-[28px] shrink-0 place-items-center font-[600] leading-[1.5] whitespace-nowrap min-w-[24px] px-[3px] py-[2px] rounded-[3px] text-[length:var(--question-font-size,15px)] bg-[var(--secondary)] text-[color:var(--primary)]"
      : "grid min-h-[28px] shrink-0 place-items-center font-[600] leading-[1.5] whitespace-nowrap min-w-[28px] px-[5px] py-[3px] rounded-[6px] text-[length:var(--question-font-size)] bg-[var(--primary)] text-[color:var(--on-primary)]"),

    questionPrompt: workspaceStyles.questionPrompt + " " + (workspaceVariant === "reading"
      ? "pt-[3px] text-[color:var(--text)] text-[length:var(--question-font-size,15px)] font-[400] leading-[var(--reading-question-line-height,1.6)]"
      : "pt-[2px] text-[color:var(--text)] text-[length:var(--question-font-size)] font-[400] leading-[1.6]"),

    flagButton: workspaceStyles.flagButton + " " + (workspaceVariant === "reading"
      ? "inline-flex min-w-[32px] min-h-[32px] items-center justify-center gap-[5px] p-[5px] border-0 rounded-[4px] text-[color:var(--text-muted)] text-[11px] font-[500] leading-[1.5] whitespace-nowrap"
      : "inline-flex min-w-[34px] min-h-[34px] items-center justify-center gap-[5px] p-[6px] border border-solid border-[color:var(--control-border)] rounded-[7px] bg-[var(--surface)] text-[color:var(--text-muted)] text-[11px] font-[500] leading-[1.5] whitespace-nowrap"),

    flaggedButton: workspaceStyles.flaggedButton + " " + (workspaceVariant === "reading"
      ? "[&>span]:hidden"
      : "[@media(max-width:1200px)]:[&>span]:hidden"),

    answerChoices: (workspaceVariant === "reading"
      ? "grid grid-cols-[minmax(0,1fr)] gap-[1px] mt-[6px] mr-0 mb-0 ml-[34px]"
      : "grid gap-[9px] mt-[18px]"),

    booleanChoices: (workspaceVariant === "reading"
      ? "flex flex-wrap items-center gap-x-[16px] gap-y-0 mt-[4px] mr-0 mb-0 ml-[34px] [&>label]:min-h-[36px] [&>label]:items-center [&>label]:gap-[7px] [&>label]:px-[4px] [&>label]:py-[4px] [&>label]:whitespace-nowrap [&>label>input]:mt-0 [&>div]:items-center [@media(pointer:coarse)]:[&>label]:min-h-[44px]"
      : "grid grid-cols-3 gap-[8px] mt-[18px] [@media(max-width:1200px)_and_(width>767px)]:grid-cols-1 [@media(max-width:380px)]:grid-cols-1 [&>label]:items-center [&>label]:gap-[7px] [&>label]:px-[8px] [&>label]:py-[10px] [@media(max-width:767px)_and_(width>380px)]:[&>label]:gap-[5px] [@media(max-width:767px)_and_(width>380px)]:[&>label]:px-[6px] [@media(max-width:380px)]:[&>label]:gap-[9px] [@media(max-width:380px)]:[&>label]:px-[12px] [&>label>input]:size-[15px] [&>label>input]:m-0"),

    choiceLabel: workspaceStyles.choiceLabel + " " + (workspaceVariant === "reading"
      ? "flex min-w-0 cursor-pointer font-[400] leading-[var(--reading-question-line-height,1.6)] [&>span]:min-w-0 [&>span]:[overflow-wrap:anywhere] [&>input]:shrink-0 [&>input]:accent-[var(--primary)] min-h-[36px] items-start gap-[10px] px-[6px] py-[6px] border-0 rounded-[4px] bg-transparent text-[color:var(--text)] text-[length:var(--question-font-size,15px)] [@media(max-width:767px)]:min-h-[44px] [&>input]:size-[17px] [&>input]:mt-[4px] [&>input]:mx-0 [&>input]:mb-0"
      : "flex min-w-0 cursor-pointer font-[400] leading-[1.6] [&>span]:min-w-0 [&>span]:[overflow-wrap:anywhere] [&>input]:shrink-0 [&>input]:accent-[var(--primary)] min-h-[44px] items-start gap-[10px] px-[12px] py-[11px] border border-solid border-[color:var(--control-border)] rounded-[8px] bg-[var(--surface)] text-[color:var(--text)] text-[length:var(--question-font-size)] [&>input]:size-[16px] [&>input]:mt-[3px] [&>input]:mx-0 [&>input]:mb-0"),

    textAnswer: workspaceStyles.textAnswer + " " + (workspaceVariant === "reading"
      ? "flex flex-wrap items-center gap-[9px] mt-[8px] mr-0 mb-0 ml-[34px] [&>input]:w-[min(100%,350px)] [&>input]:px-[12px] [&>input]:py-[7px] [&>input]:rounded-[5px] [&>input]:min-w-0 [&>input]:min-h-[40px] [@media(max-width:767px)]:[&>input]:min-h-[44px] [&>input]:border [&>input]:border-solid [&>input]:border-[color:var(--control-border)] [&>input]:bg-[var(--surface)] [&>input]:text-[color:var(--text)] [&>input]:font-[400] [&>input]:leading-[1.5] [&>input]:text-[length:var(--question-font-size,15px)]"
      : "flex flex-wrap items-center gap-[9px] mt-[16px] mr-0 mb-0 ml-[38px] [@media(max-width:380px)]:ml-0 [&>input]:w-[min(100%,350px)] [&>input]:px-[13px] [&>input]:py-[10px] [&>input]:rounded-[8px] [&>input]:min-w-0 [&>input]:min-h-[44px] [&>input]:border [&>input]:border-solid [&>input]:border-[color:var(--control-border)] [&>input]:bg-[var(--background)] [&>input]:text-[color:var(--text)] [&>input]:font-[400] [&>input]:leading-[1.5] [&>input]:text-[length:var(--question-font-size)]"),

    matchingSelect: workspaceStyles.matchingSelect + " " + (workspaceVariant === "reading"
      ? "w-[calc(100%_-_34px)] mt-[8px] mr-0 mb-0 ml-[34px] px-[12px] py-[7px] rounded-[5px] min-w-0 min-h-[40px] [@media(max-width:767px)]:min-h-[44px] border border-solid border-[color:var(--control-border)] bg-[var(--surface)] text-[color:var(--text)] font-[400] leading-[1.5] text-[length:var(--question-font-size,15px)]"
      : "w-[calc(100%_-_38px)] mt-[16px] mr-0 mb-0 ml-[38px] px-[12px] py-[10px] rounded-[8px] min-w-0 min-h-[44px] border border-solid border-[color:var(--control-border)] bg-[var(--background)] text-[color:var(--text)] font-[400] leading-[1.5] text-[length:var(--question-font-size)] [@media(max-width:380px)]:w-full [@media(max-width:380px)]:ml-0"),

    srOnly: "absolute w-px h-px overflow-hidden p-0 border-0 [clip-path:inset(50%)] whitespace-nowrap",

    wordCount: "text-[color:var(--text-muted)] text-[12px] leading-[1.5] font-[400]",

    dangerText: "text-[color:var(--danger)] text-[12px] leading-[1.5] font-[500]",

    questionHeading: "grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-[10px]" +
      (workspaceVariant === "listening"
        ? " [@media(max-width:380px)]:gap-[7px]"
        : ""),

    questionActions: "flex min-w-0 flex-wrap items-center justify-between gap-[8px] text-[color:var(--text-muted)] text-[12px] leading-[1.5] font-[400] empty:hidden" +
      (workspaceVariant === "reading"
        ? " mt-[4px]"
        : " mt-[10px]"),

    clearAnswer: "min-h-[32px] ml-auto p-[4px] border-0 rounded-[4px] bg-transparent text-[color:var(--brand-accent)] text-[12px] leading-[1.5] underline-offset-[4px] [&:hover:not(:disabled)]:text-[color:var(--danger)] [&:hover:not(:disabled)]:underline" +
      (workspaceVariant === "reading"
        ? " font-[400]"
        : " font-[500]")
  } : classNames;
  const id = "question-" + question.id;
  const text = value && "text" in value ? value.text : "";
  const limitOk = withinWordLimit(text, { maxWords: question.config.max_words, allowNumber: question.config.allow_number });
  const words = countWordsAndNumbers(text);
  const choice = value && "choice" in value ? value.choice : "";
  const choices = value && "choices" in value ? value.choices : [];
  const matching = question.type.startsWith("MATCHING_");
  const boolean = question.type === "TRUE_FALSE_NOT_GIVEN" || question.type === "YES_NO_NOT_GIVEN";
  const maxChoices = question.config.select_count ?? question.marks;

  if (review) {
    const verdict = reviewVerdict(review, question.id);
    const correctKeys = review.visible
      ? reviewCorrectKeys(review.entries.get(question.id))
      : [];

    return (
      <section
        id={id}
        className={[
          s.questionCard,
          current ? s.questionCurrent : ""
        ].join(" ")}
      >
        <div className={s.questionHeading}>
          <span
            className={
              current ? s.currentQuestionNumber : s.questionNumber
            }
          >
            {question.numbers.join("–")}
          </span>

          <div className={s.questionPrompt}>
            <Markdown
              text={question.content?.replace(/\{\{gap\}\}/gi, "")}
              classNames={s}
              workspace={Boolean(workspaceVariant)}
            />
          </div>
        </div>

        {question.answer_format === "TEXT" ? (
          <div className="mt-2 ml-[34px] max-w-full [overflow-wrap:anywhere]">
            <ReviewInlineStatus
              review={review}
              questionId={question.id}
              value={value ?? null}
              displayValue={text || "—"}
            />
          </div>
        ) : matching ? (
          <div className="mt-2 ml-[34px] max-w-full [overflow-wrap:anywhere]">
            <span className="inline-flex min-h-10 items-center rounded-[5px] border border-solid border-[color:var(--border)] bg-[var(--surface)] px-3 py-2">
              {choice
                ? question.options?.find(
                    (option) => option.key === choice
                  )?.text ?? choice
                : "Bỏ trống"}
            </span>
          </div>
        ) : (
          <div className={
            boolean ? s.booleanChoices : s.answerChoices
          }>
            {question.options?.map((option) => {
              const selected =
                question.answer_format === "MULTI_CHOICE"
                  ? choices.includes(option.key)
                  : choice === option.key;

              const correctKey = correctKeys.includes(option.key);
              const wrongSelection =
                review.visible &&
                correctKeys.length > 0 &&
                selected &&
                !correctKey;

              return (
                <div
                  key={option.key}
                  className={[
                    s.choiceLabel,
                    selected && !review.visible
                      ? "bg-[var(--secondary)] text-[color:var(--text)]"
                      : "",
                    wrongSelection
                      ? "bg-[var(--error-bg,transparent)] border-[color:var(--danger)] text-[color:var(--danger)]"
                      : "",
                    correctKey
                      ? "bg-[var(--success-bg,transparent)] border-[color:var(--success,var(--primary))] text-[color:var(--success,var(--primary))]"
                      : "",
                    "cursor-default"
                  ].join(" ")}
                >
                  <span aria-hidden="true" className="shrink-0">
                    {selected ? "●" : "○"}
                  </span>

                  <span className="flex-1">
                    {boolean
                      ? option.text
                      : <><strong>{option.key}.</strong> {option.text}</>}
                  </span>

                  {wrongSelection ? (
                    <span
                      aria-label="Đã chọn sai"
                      className="shrink-0 text-[15px] font-semibold"
                    >
                      ×
                    </span>
                  ) : correctKey ? (
                    <span
                      aria-label={selected ? "Đã chọn đúng" : "Đáp án đúng"}
                      className="shrink-0 text-[15px] font-semibold"
                    >
                      ✓
                    </span>
                  ) : selected ? (
                    <span className="shrink-0 text-[12px] font-medium">
                      Đã chọn
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}

        <ReviewFeedback
          review={review}
          questionId={question.id}
          compact={
            question.answer_format === "TEXT" ||
            (!matching && correctKeys.length > 0 &&
              verdict.tone !== "partial")
          }
        />
      </section>
    );
  }
  return <fieldset id={id} className={[s.questionCard, current ? s.questionCurrent : ""].join(" ")} onFocus={onFocus}>
    <legend className={s.srOnly}>Câu {question.numbers.join("–")}</legend>
    <div className={s.questionHeading}>
      <span className={current ? s.currentQuestionNumber : s.questionNumber}>{question.numbers.join("–")}</span>
      <div id={"question-label-" + question.id} className={s.questionPrompt}><Markdown text={question.content?.replace(/\{\{gap\}\}/gi, "")} classNames={s} workspace={Boolean(workspaceVariant)} /></div>
      <button type="button" className={[s.flagButton, flagged ? s.flaggedButton : ""].join(" ")}
        disabled={disabled} aria-label={flagged ? "Bỏ đánh dấu câu " + question.numbers.join("–") : "Đánh dấu xem lại câu " + question.numbers.join("–")}
        aria-pressed={flagged} title={flagged ? "Bỏ đánh dấu xem lại" : "Đánh dấu xem lại"} onClick={onFlag}>
        <AppIcon name="flag" width="18" height="18" />{flagged && <span>Xem lại</span>}
      </button>
    </div>
    {question.answer_format === "TEXT" ? <div className={s.textAnswer}>
      <input aria-labelledby={"question-label-" + question.id} aria-describedby={"word-count-" + question.id}
        value={text} maxLength={200} placeholder="Nhập câu trả lời…" disabled={disabled} autoComplete="off" autoCapitalize="none" spellCheck={false}
        className={!limitOk ? s.inputInvalid : ""} onChange={(event) => onChange(event.target.value.trim() ? { text: event.target.value } : null)} />
      <span id={"word-count-" + question.id} className={limitOk ? s.wordCount : s.dangerText}>
        {text ? (!limitOk ? "Vượt giới hạn từ" : "Đã điền (" + (words.words + words.numbers) + " từ)") : question.config.max_words === null ? "Chưa trả lời" : "Giới hạn: " + question.config.max_words + " từ" + (question.config.allow_number ? " và/hoặc 1 số" : "")}
      </span>
    </div> : question.answer_format === "CHOICE" && matching ? <select className={s.matchingSelect}
      aria-labelledby={"question-label-" + question.id} value={choice} disabled={disabled} onChange={(event) => onChange(event.target.value ? { choice: event.target.value } : null)}>
      <option value="">Chọn đáp án…</option>{question.options?.map((option) => <option value={option.key} key={option.key}>{option.key.trim() === option.text.trim() ? option.key : option.key + " \u2014 " + option.text}</option>)}
    </select> : <div className={boolean ? s.booleanChoices : s.answerChoices}>
      {question.options?.map((option) => {
        const multiple = question.answer_format === "MULTI_CHOICE";
        const checked = multiple ? choices.includes(option.key) : choice === option.key;
        return <label key={option.key} className={[s.choiceLabel, checked ? s.choiceSelected : ""].join(" ")}>
          <input data-workspace-local-focus={workspaceVariant ? "" : undefined} type={multiple ? "checkbox" : "radio"} name={"answer-" + question.id} checked={checked}
            disabled={disabled || (multiple && !checked && choices.length >= maxChoices)} onChange={() => {
              if (!multiple) { onChange({ choice: option.key }); return; }
              const next = checked ? choices.filter((item) => item !== option.key) : [...choices, option.key];
              onChange(next.length ? { choices: next } : null);
            }} />
          <span>{boolean ? option.text : <><strong>{option.key}.</strong> {option.text}</>}</span>
        </label>;
      })}
    </div>}
    <div className={s.questionActions}>
      {question.answer_format === "MULTI_CHOICE" && <span>Chọn {maxChoices} đáp án · Đã chọn {choices.length}</span>}
      {value && <button type="button" className={s.clearAnswer} disabled={disabled} onClick={() => onChange(null)}>Xóa đáp án</button>}
    </div>
  </fieldset>;
}
