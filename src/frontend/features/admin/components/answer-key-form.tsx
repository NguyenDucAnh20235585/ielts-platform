"use client";

import { useRef, useState } from "react";
import { Markdown } from "@/frontend/features/student/components/markdown";
import type { AdminQuestion } from "../client-types";
import { readAnswerKey } from "../state/answer-key";
import { saveIntent, useEditorForm, type SaveNode } from "../state/use-editor-form";
import { AdminIcon } from "./admin-icons";
import { control, smallSecondary, themeTransition } from "./admin-styles";
import { Alert } from "./admin-ui";
import { EditorError } from "./content-forms";
import { checkbox, editorForm, field, fields, inlineHeading, muted, optionList, removeButton } from "./workspace-ui";

export function AnswerKeyForm({ question, readOnly, onSave }: {
  question: AdminQuestion;
  readOnly: boolean;
  onSave: SaveNode;
}) {
  const saved = readAnswerKey(question);
  const config = question.answer_key?.grading_config as
    | { case_sensitive?: boolean; strip_punctuation?: boolean }
    | undefined;
  const [selection, setSelection] = useState(saved.choices);
  const [accepted, setAccepted] = useState(saved.accepted);
  const [explanation, setExplanation] = useState(question.answer_key?.explanation ?? "");
  const [caseSensitive, setCaseSensitive] = useState(config?.case_sensitive ?? false);
  const [stripPunctuation, setStripPunctuation] = useState(config?.strip_punctuation ?? true);
  const lastVariant = useRef<HTMLInputElement>(null);
  const requiredChoices = question.answer_format === "MULTI_CHOICE" ? question.marks : 1;
  const choices = selection.filter((choice) => saved.options.has(choice));
  const form = useEditorForm({ choices, accepted, explanation, caseSensitive, stripPunctuation });
  return (
    <form
      id="admin-editor-form"
      className={editorForm}
      onSubmit={(event) => {
        event.preventDefault();
        if (readOnly) return;
        void form.save(async () => {
          let correct: Record<string, unknown>;
          if (question.answer_format === "TEXT") {
            const variants = accepted.map((answer) => answer.trim()).filter(Boolean);
            if (variants.length === 0) throw new Error("Nhập ít nhất một đáp án được chấp nhận.");
            correct = { accepted: [...new Set(variants)] };
          } else {
            if (choices.length !== requiredChoices) throw new Error("Chọn đúng " + requiredChoices + " đáp án.");
            correct = question.answer_format === "MULTI_CHOICE" ? { choices } : { choice: choices[0] };
          }
          await onSave({
            correct_answer: correct,
            explanation: explanation || null,
            grading_config:
              question.answer_format === "TEXT"
                ? { case_sensitive: caseSensitive, strip_punctuation: stripPunctuation }
                : null,
          }, saveIntent(event));
        });
      }}
    >
      {form.error && <EditorError message={form.error} />}
      <div className="leading-relaxed [overflow-wrap:anywhere]">
        <Markdown workspace text={question.content} preserveLines />
      </div>
      <fieldset disabled={readOnly || form.busy} className={fields}>
        {question.answer_format === "TEXT" ? (
          <>
            <div className={optionList}>
              <div className={inlineHeading}>
                <strong>Đáp án được chấp nhận</strong>
                <small>{accepted.length}/20</small>
              </div>
              {accepted.map((answer, index) => (
                <div className="flex min-w-0 items-center gap-[8px]" key={index}>
                  <input
                    className={control}
                    ref={index === accepted.length - 1 ? lastVariant : null}
                    data-editor-focus={index === 0 || undefined}
                    aria-label={"Đáp án được chấp nhận " + (index + 1)}
                    maxLength={200}
                    value={answer}
                    onChange={(event) => setAccepted(accepted.map((item, i) => (i === index ? event.target.value : item)))}
                  />
                  <button
                    className={removeButton}
                    type="button"
                    aria-label={"Xóa đáp án " + (index + 1)}
                    disabled={accepted.length <= 1}
                    onClick={() => setAccepted(accepted.filter((_, i) => i !== index))}
                  >
                    <AdminIcon name="trash" />
                  </button>
                </div>
              ))}
              <button
                className={smallSecondary}
                type="button"
                disabled={accepted.length >= 20}
                onClick={() => {
                  setAccepted([...accepted, ""]);
                  requestAnimationFrame(() => lastVariant.current?.focus());
                }}
              >
                <AdminIcon name="plus" />
                Thêm biến thể
              </button>
            </div>
            <small className={muted}>
              {question.config.max_words == null ? "Chưa đặt giới hạn từ" : "Tối đa " + question.config.max_words + " từ"}
              {question.config.allow_number ? " và một số" : ""}.
            </small>
            <label className={checkbox}>
              <input type="checkbox" checked={caseSensitive} onChange={(event) => setCaseSensitive(event.target.checked)} />
              Phân biệt hoa/thường
            </label>
            <label className={checkbox}>
              <input
                type="checkbox"
                checked={stripPunctuation}
                onChange={(event) => setStripPunctuation(event.target.checked)}
              />
              Bỏ qua dấu câu khi chấm
            </label>
          </>
        ) : (
          <div className="grid min-w-0 gap-[10px] text-[13px]">
            <strong>
              {question.answer_format === "MULTI_CHOICE" ? "Chọn " + question.marks + " đáp án đúng" : "Chọn đáp án đúng"}
            </strong>
            {(saved.removed.length > 0 || saved.options.size < requiredChoices) && (
              <Alert danger>
                {saved.removed.length > 0 && `Lựa chọn ${saved.removed.join(", ")} trong đáp án đã lưu không còn tồn tại. `}
                {saved.options.size < requiredChoices
                  ? `Câu này cần ít nhất ${requiredChoices} lựa chọn.${readOnly ? "" : " Hãy bổ sung ở câu hỏi hoặc nhóm."}`
                  : !readOnly && "Chọn lại đáp án rồi lưu."}
              </Alert>
            )}
            {question.options?.map((option, index) => (
              <label
                key={option.key}
                className={[
                  "flex min-w-0 cursor-pointer items-start gap-3 rounded-md border border-solid px-3 py-2.5 text-[13px] [overflow-wrap:anywhere]",
                  "has-[:disabled]:cursor-not-allowed [&>input]:mt-[3px] [&>input]:size-[16px] [&>input]:shrink-0 [&>input]:accent-[var(--primary)]",
                  choices.includes(option.key)
                    ? "border-[color:var(--primary)] bg-[var(--surface-hover)]"
                    : "border-[color:var(--border)] bg-[var(--surface)]",
                  themeTransition,
                ].join(" ")}
              >
                <input
                  type={question.answer_format === "MULTI_CHOICE" ? "checkbox" : "radio"}
                  name="answer-key"
                  data-editor-focus={(choices.length ? choices[0] === option.key : index === 0) || undefined}
                  value={option.key}
                  checked={choices.includes(option.key)}
                  onChange={() =>
                    setSelection(
                      question.answer_format === "CHOICE"
                        ? [option.key]
                        : choices.includes(option.key)
                          ? choices.filter((value) => value !== option.key)
                          : [...choices, option.key],
                    )
                  }
                />
                <strong>{option.key}</strong>
                <span>{option.text}</span>
              </label>
            ))}
          </div>
        )}
        <label className={field}>
          <span>
            Lời giải <small>Markdown · Tùy chọn</small>
          </span>
          <textarea
            className={control}
            rows={4}
            maxLength={5000}
            value={explanation}
            onChange={(event) => setExplanation(event.target.value)}
            placeholder="Giải thích đáp án và dẫn chứng…"
          />
        </label>
      </fieldset>
    </form>
  );
}
