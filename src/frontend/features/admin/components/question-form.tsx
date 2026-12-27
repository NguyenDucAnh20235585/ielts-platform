"use client";

import { useState, type FormEvent } from "react";
import type { Option } from "@/shared/test/question-options";
import { ALLOWED_FORMATS, defaultAnswerFormat } from "@/shared/admin/question-rules";
import { dbValueOf, QUESTION_TYPES, ANSWER_FORMATS_API, type DbQuestionType } from "@/shared/test/api-enums";
import type { RulesInput } from "@/shared/grading/schemas";
import { questionLabels, type AdminGroup, type AdminQuestion } from "../client-types";
import { useAdmin } from "../state/admin-context";
import { saveIntent, useEditorForm, type SaveNode } from "../state/use-editor-form";
import type { QuestionPane } from "../state/workspace-navigation";
import { control } from "./admin-styles";
import { AnswerKeyForm } from "./answer-key-form";
import { EditorError, InsertPosition, OptionsEditor, RulesEditor, validateOptions } from "./content-forms";
import { editorForm, field, fields, muted, ruleBox, workspaceTab } from "./workspace-ui";

type QuestionProps = {
  question?: AdminQuestion;
  group: AdminGroup;
  readOnly: boolean;
  onSave: SaveNode;
  pane: QuestionPane;
};

const panes = [
  { value: "content", label: "Câu hỏi" },
  { value: "answer", label: "Đáp án" },
  { value: "rules", label: "Quy tắc" },
] as const;

export function QuestionForm({ onChangePane, ...props }: QuestionProps & {
  onChangePane: (value: QuestionPane) => void;
}) {
  const { dirty } = useAdmin();
  const { question, readOnly, pane } = props;

  return (
    <div className="mx-auto w-full max-w-[780px]">
      <div
        role="group"
        aria-label="Thông tin câu hỏi"
        className="sticky top-0 z-[1] flex items-stretch gap-3 border-b border-solid border-[color:var(--border)] bg-[var(--surface)] px-4 sm:gap-5 sm:px-6"
      >
        {/* Pressing Enter in a field saves here, even when the answer tab can submit. */}
        {pane !== "answer" && dirty && <button type="submit" form="admin-editor-form" hidden />}
        {panes.map(({ value, label }) => {
          const saveFirst = value === "answer" && pane !== "answer" && dirty;
          return (
            <button
              key={value}
              type={saveFirst ? "submit" : "button"}
              form="admin-editor-form"
              value={value}
              aria-pressed={pane === value}
              disabled={value === "answer" && !question && !dirty}
              onClick={saveFirst ? undefined : () => onChangePane(value)}
              className={workspaceTab}
            >
              {saveFirst ? "Lưu và mở đáp án" : label}
            </button>
          );
        })}
      </div>
      {pane === "answer" && question ? (
        <AnswerKeyForm question={question} readOnly={readOnly} onSave={props.onSave} />
      ) : (
        <QuestionContent {...props} />
      )}
    </div>
  );
}

function QuestionContent({ question, group, readOnly, onSave, pane }: QuestionProps) {
  const [type, setType] = useState(question?.type ?? "MCQ_SINGLE");
  const [format, setFormat] = useState(question?.answer_format ?? "CHOICE");
  const [content, setContent] = useState(question?.content ?? "");
  const [displayNumber, setDisplayNumber] = useState(question?.display_number?.toString() ?? "");
  const [position, setPosition] = useState("");
  const [optionsMode, setOptionsMode] = useState<"keep" | "group" | "own">(
    question ? "keep" : group.options?.length ? "group" : "own",
  );
  const [options, setOptions] = useState<Option[]>(
    question?.options ?? [
      { key: "A", text: "" },
      { key: "B", text: "" },
    ],
  );
  const [ruleMode, setRuleMode] = useState<"keep" | "group" | "custom">(question ? "keep" : "group");
  const [rules, setRules] = useState<RulesInput>(question?.config ?? group.rules);
  const [selectCount, setSelectCount] = useState(question?.config.select_count ?? 2);
  const value = { type, format, content, displayNumber, position, optionsMode, options, ruleMode, rules, selectCount };
  const form = useEditorForm(value);
  const dbType = dbValueOf(QUESTION_TYPES, type) as DbQuestionType;
  const allowed = ALLOWED_FORMATS[dbType];
  const ownOptions = type === "MCQ_SINGLE" || type === "MCQ_MULTI";

  function changeType(next: string) {
    const parsed = dbValueOf(QUESTION_TYPES, next) as DbQuestionType;
    setType(QUESTION_TYPES[parsed]);
    setFormat(ANSWER_FORMATS_API[defaultAnswerFormat(parsed, Boolean(group.options?.length))]);
    setOptionsMode(group.options?.length ? "group" : "own");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnly) return;
    void form.save(async () => {
      if (!content.trim()) throw new Error("Nhập nội dung câu hỏi.");
      if (ownOptions && optionsMode === "own") validateOptions(options);
      if (type === "MCQ_MULTI" && (selectCount < 2 || selectCount > 5))
        throw new Error("Số đáp án cần chọn phải từ 2 đến 5.");
      const payload: Record<string, unknown> = {
        type,
        answer_format: format,
        content: content.trim(),
        display_number: displayNumber ? Number(displayNumber) : null,
      };
      if (!question && position) payload.order_no = Number(position);
      if (ownOptions && optionsMode !== "keep")
        payload.options =
          optionsMode === "own" && options.length
            ? options.map((option) => ({ key: option.key.trim(), text: option.text.trim() }))
            : null;
      if (!ownOptions && type !== question?.type) payload.options = null;
      if (ruleMode !== "keep")
        payload.config =
          ruleMode === "group"
            ? type === "MCQ_MULTI"
              ? { select_count: selectCount }
              : {}
            : { ...rules, ...(type === "MCQ_MULTI" ? { select_count: selectCount } : {}) };
      else if (type === "MCQ_MULTI" && (selectCount !== question?.config.select_count || question?.type !== "MCQ_MULTI"))
        payload.config = { ...rules, select_count: selectCount };
      await onSave(payload, saveIntent(event));
    });
  }
  const effectiveRules = ruleMode === "keep" ? question?.config : group.rules;
  const currentOptions = optionsMode === "keep" ? question?.options : group.options;
  const editableOptions = optionsMode === "own" || (
    optionsMode === "keep" && !group.options?.length && !!question?.options?.length
  );

  return (
    <form id="admin-editor-form" className={editorForm} onSubmit={submit}>
      {form.error && <EditorError message={form.error} />}
      <fieldset disabled={readOnly || form.busy} className={fields}>
        {pane === "content" ? (
          <>
            <label className={field}>
              <span>Dạng câu hỏi</span>
              <select className={control} value={type} onChange={(event) => changeType(event.target.value)}>
                {Object.entries(questionLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {allowed.length > 1 && (
              <label className={field}>
                <span>Định dạng trả lời</span>
                <select
                  className={control}
                  value={format}
                  onChange={(event) => setFormat(event.target.value as typeof format)}
                >
                  {allowed.map((value) => (
                    <option key={value} value={ANSWER_FORMATS_API[value]}>
                      {value === "text" ? "Nhập văn bản" : value === "choice" ? "Chọn một đáp án" : "Chọn nhiều đáp án"}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className={field}>
              <span>
                Nội dung câu hỏi <b>*</b>
              </span>
              <textarea
                className={control}
                required
                data-editor-focus
                rows={3}
                maxLength={5000}
                value={content}
                onChange={(event) => setContent(event.target.value)}
              />
            </label>
            {ownOptions ? (
              <>
                <label className={field}>
                  <span>Lựa chọn trả lời</span>
                  <select
                    className={control}
                    value={optionsMode}
                    onChange={(event) => setOptionsMode(event.target.value as typeof optionsMode)}
                  >
                    {question && <option value="keep">Giữ lựa chọn hiện tại</option>}
                    <option value="group">Dùng lựa chọn của nhóm</option>
                    <option value="own">Tùy chỉnh cho câu này</option>
                  </select>
                </label>
                {editableOptions ? (
                  <OptionsEditor
                    value={optionsMode === "keep" && question?.options ? question.options : options}
                    onChange={(items) => {
                      setOptionsMode("own");
                      setOptions(items);
                    }}
                  />
                ) : (
                  <div className="grid gap-2 text-[13px] [overflow-wrap:anywhere]">
                    {currentOptions?.length ? currentOptions.map((option) => (
                      <p className="flex gap-3" key={option.key}>
                        <strong className="text-[color:var(--primary)]">{option.key}</strong> {option.text}
                      </p>
                    )) : <p className={muted}>Chưa có lựa chọn. Thêm ở nhóm hoặc tùy chỉnh cho câu này.</p>}
                  </div>
                )}
              </>
            ) : format === "CHOICE" && (
              <p className={muted}>
                {type === "TRUE_FALSE_NOT_GIVEN" || type === "YES_NO_NOT_GIVEN"
                  ? "Dạng câu này dùng bộ lựa chọn cố định."
                  : "Dùng lựa chọn của nhóm câu hỏi."}
              </p>
            )}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(170px,100%),1fr))] gap-3">
              <label className={field}>
                <span>Số câu bắt đầu</span>
                <input
                  className={control}
                  type="number"
                  min={1}
                  max={200}
                  value={displayNumber}
                  onChange={(event) => setDisplayNumber(event.target.value)}
                  placeholder="Tự động"
                />
              </label>
              {!question && <InsertPosition value={position} onChange={setPosition} count={group.questions.length} />}
            </div>
          </>
        ) : (
          <>
            <label className={field}>
              <span>Quy tắc câu hỏi</span>
              <select
                className={control}
                data-editor-focus
                value={ruleMode}
                onChange={(event) => setRuleMode(event.target.value as typeof ruleMode)}
              >
                {question && <option value="keep">Giữ quy tắc hiện tại</option>}
                <option value="group">Dùng quy tắc nhóm</option>
                <option value="custom">Tùy chỉnh câu này</option>
              </select>
            </label>
            {ruleMode === "custom" ? (
              <RulesEditor value={rules} onChange={setRules} />
            ) : (
              <div className={ruleBox}>
                <p>Giới hạn từ · {effectiveRules?.max_words ?? "Chưa đặt"}</p>
                <p>Cho phép số · {effectiveRules?.allow_number ? "Có" : "Không"}</p>
                <p>Dùng lại lựa chọn · {effectiveRules?.allow_option_reuse ? "Có" : "Không"}</p>
              </div>
            )}
            {format === "TEXT" && (
              <p className={muted}>Đặt giới hạn từ tại nhóm hoặc tùy chỉnh cho câu này trước khi xuất bản.</p>
            )}
          </>
        )}
        {type === "MCQ_MULTI" && (
          <label className={field}>
            <span>Số đáp án cần chọn</span>
            <input
              className={control}
              type="number"
              required
              min={2}
              max={5}
              value={selectCount}
              onChange={(event) => setSelectCount(Number(event.target.value))}
            />
          </label>
        )}
        <p className={muted}>
          Điểm tối đa · {format === "MULTI_CHOICE" ? selectCount : 1}
          {type === "MCQ_MULTI" && " · Mỗi đáp án chiếm một số câu."}
        </p>
      </fieldset>
    </form>
  );
}
