"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Option } from "@/shared/test/question-options";
import { isValidObjectKey } from "@/shared/admin/object-key";
import type { RulesInput } from "@/shared/grading/schemas";
import { Markdown } from "@/frontend/features/student/components/markdown";
import type { AdminSection, AdminGroup } from "../client-types";
import { useEditorForm, type SaveNode } from "../state/use-editor-form";
import { AdminIcon } from "./admin-icons";
import { Alert } from "./admin-ui";
import { control, smallSecondary } from "./admin-styles";
import {
  checkbox, editorForm, field, fields, inlineHeading, muted, optionList,
  removeButton, ruleBox, scrollPane, textButton,
} from "./workspace-ui";

const markdownPreview = `${scrollPane} max-h-[540px] rounded-[8px] border border-solid border-[color:var(--border)] bg-[var(--surface)] p-[14px] font-[400] leading-[1.8]`;

type Props = { readOnly: boolean; onSave: SaveNode; siblingCount: number };
function validateKey(value: string) {
  if (value && !isValidObjectKey(value))
    throw new Error("Nhập đúng đường dẫn tệp trong storage, tối đa 500 ký tự. Cho phép dấu cách và tiếng Việt; không dùng URL hoặc đường dẫn không hợp lệ.");
}

export function validateOptions(options: Option[]) {
  if (new Set(options.map((option) => option.key.trim())).size !== options.length)
    throw new Error("Mỗi lựa chọn cần có mã riêng.");
  if (options.some((option) => !option.key.trim() || !option.text.trim()))
    throw new Error("Nhập mã và nội dung cho từng lựa chọn hoặc xóa dòng trống.");
}

export function EditorError({ message }: { message: string }) {
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => {
    notice.current?.scrollIntoView({ block: "nearest" });
  }, [message]);
  return <div ref={notice}><Alert danger>{message}</Alert></div>;
}

export function InsertPosition({ value, onChange, count }: { value: string; onChange: (value: string) => void; count: number }) {
  return (
    <label className={field}>
      <span>Vị trí chèn</span>
      <select className={control} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Thêm cuối</option>
        {Array.from({ length: count }, (_, index) => (
          <option key={index} value={index + 1}>
            Trước mục {index + 1}
          </option>
        ))}
      </select>
    </label>
  );
}

export function OptionsEditor({ value, onChange }: { value: Option[]; onChange: (value: Option[]) => void }) {
  const lastOption = useRef<HTMLTextAreaElement>(null);
  return (
    <div className={optionList}>
      <div className={inlineHeading}>
        <strong>Danh sách lựa chọn</strong>
        <small>{value.length}/40</small>
      </div>
      {value.map((option, index) => (
        <div className="grid min-w-0 grid-cols-[54px_minmax(0,1fr)_34px] items-start gap-[8px]" key={index}>
          <input
            className={`${control} px-[6px]! text-center`}
            aria-label={"Mã lựa chọn " + (index + 1)}
            maxLength={10}
            placeholder="A"
            value={option.key}
            onChange={(event) =>
              onChange(value.map((item, i) => (i === index ? { ...item, key: event.target.value } : item)))
            }
          />
          <textarea
            className={control}
            rows={1}
            ref={index === value.length - 1 ? lastOption : null}
            aria-label={"Nội dung lựa chọn " + (index + 1)}
            maxLength={500}
            placeholder="Nội dung lựa chọn"
            value={option.text}
            onChange={(event) =>
              onChange(value.map((item, i) => (i === index ? { ...item, text: event.target.value } : item)))
            }
          />
          <button
            className={removeButton}
            type="button"
            aria-label={"Xóa lựa chọn " + (index + 1)}
            onClick={() => onChange(value.filter((_, i) => i !== index))}
          >
            <AdminIcon name="trash" />
          </button>
        </div>
      ))}
      <button
        className={smallSecondary}
        type="button"
        disabled={value.length >= 40}
        onClick={() => {
          const keys = new Set(value.map((option) => option.key));
          const key =
            Array.from({ length: 40 }, (_, i) => (i < 26 ? String.fromCharCode(65 + i) : String(i + 1))).find(
              (item) => !keys.has(item),
            ) ?? "";
          onChange([...value, { key, text: "" }]);
          requestAnimationFrame(() => lastOption.current?.focus());
        }}
      >
        <AdminIcon name="plus" />
        Thêm lựa chọn
      </button>
    </div>
  );
}

export function RulesEditor({
  value,
  onChange,
}: {
  value: RulesInput;
  onChange: (value: RulesInput) => void;
}) {
  return (
    <div className="grid min-w-0 gap-[14px]">
      <label className={field}>
        <span>Giới hạn số từ</span>
        <input
          className={control}
          type="number"
          min={0}
          max={10}
          step={1}
          value={value.max_words ?? ""}
          onChange={(event) =>
            onChange({ ...value, max_words: event.target.value === "" ? null : Number(event.target.value) })
          }
          placeholder="Chưa đặt"
        />
        <small>Đặt giới hạn từ 0 đến 10 cho câu trả lời bằng văn bản.</small>
      </label>
      <label className={checkbox}>
        <input
          type="checkbox"
          checked={value.allow_number ?? false}
          onChange={(event) => onChange({ ...value, allow_number: event.target.checked })}
        />
        Cho phép thêm một số trong đáp án
      </label>
      <label className={checkbox}>
        <input
          type="checkbox"
          checked={value.allow_option_reuse ?? false}
          onChange={(event) => onChange({ ...value, allow_option_reuse: event.target.checked })}
        />
        Cho phép dùng lại lựa chọn
      </label>
    </div>
  );
}

export function SectionForm({
  section,
  skill,
  readOnly,
  onSave,
  siblingCount,
}: Props & { section?: AdminSection; skill: "READING" | "LISTENING" }) {
  const [title, setTitle] = useState(section?.title ?? "");
  const [instruction, setInstruction] = useState(section?.instruction ?? "");
  const [content, setContent] = useState(section?.content ?? "");
  const [audioKey, setAudioKey] = useState(section?.audio_object_key ?? "");
  const [position, setPosition] = useState("");
  const [preview, setPreview] = useState(false);
  const form = useEditorForm({ title, instruction, content, audioKey, position });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnly) return;
    void form.save(async () => {
      validateKey(audioKey.trim());
      await onSave({
        title: title.trim() || null,
        instruction: instruction || null,
        content: skill === "READING" ? content || null : null,
        audio_object_key: skill === "LISTENING" ? audioKey.trim() || null : null,
        ...(!section && position ? { order_no: Number(position) } : {}),
      });
    });
  }
  return (
    <form id="admin-editor-form" className={editorForm} onSubmit={submit}>
      {form.error && <EditorError message={form.error} />}
      <fieldset disabled={readOnly || form.busy} className={fields}>
        <label className={field}>
          <span>Tiêu đề</span>
          <input
            className={control}
            maxLength={200}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={skill === "READING" ? "Tiêu đề bài đọc" : "Tiêu đề section nghe"}
          />
        </label>
        <label className={field}>
          <span>Hướng dẫn làm bài</span>
          <textarea
            className={control}
            rows={2}
            maxLength={5000}
            value={instruction}
            onChange={(event) => setInstruction(event.target.value)}
          />
        </label>
        {skill === "READING" ? (
          <div className={field}>
            <div className={inlineHeading}>
              <strong>Nội dung passage</strong>
              <button className={textButton} type="button" aria-pressed={preview} onClick={() => setPreview(!preview)}>
                <AdminIcon name="eye" />
                {preview ? "Soạn nội dung" : "Xem trước"}
              </button>
            </div>
            {preview ? (
              <div className={markdownPreview}>
                <Markdown workspace text={content} passage />
                {!content && <p className={muted}>Chưa có nội dung.</p>}
              </div>
            ) : (
              <textarea
                className={control}
                aria-label="Nội dung passage bằng Markdown"
                rows={16}
                maxLength={100000}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Nhập nội dung Markdown. Dùng **A** ở đầu đoạn để đánh dấu đoạn A."
              />
            )}
            <small>Dùng **in đậm**, *in nghiêng* hoặc **A** để đánh dấu đoạn.</small>
          </div>
        ) : (
          <>
            <label className={field}>
              <span>Đường dẫn tệp âm thanh</span>
              <input
                className={control}
                maxLength={500}
                value={audioKey}
                onChange={(event) => setAudioKey(event.target.value)}
                placeholder="listening/Cambridge 21 - Test 1.mp3"
              />
              <small>Dùng đường dẫn tương đối của tệp trong kho lưu trữ.</small>
            </label>
            {section?.audio && audioKey === section.audio_object_key ? (
              <MediaAudio url={section.audio.url} />
            ) : (
              <Alert>
                {audioKey
                  ? "Lưu đường dẫn để nghe thử tệp âm thanh."
                  : "Section chưa có tệp âm thanh."}
              </Alert>
            )}
          </>
        )}
        {!section && <InsertPosition value={position} onChange={setPosition} count={siblingCount} />}
      </fieldset>
    </form>
  );
}

export function GroupForm({ group, readOnly, onSave, siblingCount }: Props & { group?: AdminGroup }) {
  const [instruction, setInstruction] = useState(group?.instruction ?? "");
  const [content, setContent] = useState(group?.content ?? "");
  const [imageKey, setImageKey] = useState(group?.image_object_key ?? "");
  const [options, setOptions] = useState<Option[]>(group?.options ?? []);
  const [rules, setRules] = useState<RulesInput>(
    group?.rules ?? { max_words: null, allow_number: false, allow_option_reuse: false },
  );
  const [position, setPosition] = useState("");
  const [preview, setPreview] = useState(false);
  const form = useEditorForm({ instruction, content, imageKey, options, rules, position });
  const contentInput = useRef<HTMLTextAreaElement>(null);

  function insertGap() {
    const input = contentInput.current;
    if (!input) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const numbers = group?.questions.flatMap((item) => item.numbers) ?? [];
    const used = new Set(Array.from(content.matchAll(/\{\{gap:(\d+)\}\}/g), (match) => Number(match[1])));
    let number = numbers.find((n) => !used.has(n)) ?? numbers[0] ?? 1;
    while (used.has(number)) number++;
    const token = `{{gap:${number}}}`;
    const next = content.slice(0, start) + token + content.slice(end);
    if (next.length > input.maxLength) {
      input.setCustomValidity("Nội dung nhóm vượt quá giới hạn 100.000 ký tự.");
      input.reportValidity();
      input.setCustomValidity("");
      return;
    }
    setContent(next);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + 6, start + token.length - 2);
    });
  }

  return (
    <form
      id="admin-editor-form"
      className={editorForm}
      onSubmit={(event) => {
        event.preventDefault();
        if (readOnly) return;
        void form.save(async () => {
          if (!instruction.trim()) throw new Error("Nhập hướng dẫn cho nhóm câu hỏi.");
          validateKey(imageKey.trim());
          validateOptions(options);
          await onSave({
            instruction: instruction.trim(),
            content: content || null,
            image_object_key: imageKey.trim() || null,
            options: options.length ? options.map((option) => ({ key: option.key.trim(), text: option.text.trim() })) : null,
            rules,
            ...(!group && position ? { order_no: Number(position) } : {}),
          });
        });
      }}
    >
      {form.error && <EditorError message={form.error} />}
      <fieldset disabled={readOnly || form.busy} className={fields}>
        <label className={field}>
          <span>
            Hướng dẫn nhóm <b>*</b>
          </span>
          <textarea
            className={control}
            required
            rows={2}
            maxLength={5000}
            value={instruction}
            onChange={(event) => setInstruction(event.target.value)}
            placeholder="Questions 1–5. Choose the correct letter…"
          />
        </label>
        <div className={field}>
          <div className={inlineHeading}>
            <strong>Nội dung bổ sung</strong>
            <button className={textButton} type="button" aria-pressed={preview} onClick={() => setPreview(!preview)}>
              {preview ? "Soạn" : "Xem trước"}
            </button>
          </div>
          {preview ? (
            <div className={markdownPreview}>
              <Markdown workspace text={content} />
            </div>
          ) : (
            <textarea
              className={control}
              ref={contentInput}
              aria-label="Nội dung nhóm"
              rows={6}
              maxLength={100000}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Markdown, bảng, nội dung completion…"
            />
          )}
          {!preview && (
            <button className={textButton} type="button" onClick={insertGap}>
              <AdminIcon name="plus" width="16" height="16" />Chèn chỗ trống
            </button>
          )}
        </div>
        <OptionsEditor value={options} onChange={setOptions} />
        <div className={ruleBox}>
          <h3>Quy tắc nhóm</h3>
          <RulesEditor value={rules} onChange={setRules} />
        </div>
        <label className={field}>
          <span>
            Đường dẫn hình minh họa <small>Tùy chọn</small>
          </span>
          <input
            className={control}
            maxLength={500}
            value={imageKey}
            onChange={(event) => setImageKey(event.target.value)}
            placeholder="images/Map (Part 2).png"
          />
        </label>
        {group?.image && imageKey === group.image_object_key && <MediaImage url={group.image.url} />}
        {!group && <InsertPosition value={position} onChange={setPosition} count={siblingCount} />}
      </fieldset>
    </form>
  );
}

export function MediaAudio({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="grid min-w-0 gap-[10px] rounded-[10px] border border-solid border-[color:var(--border)] bg-[var(--surface-hover)] p-[14px] [&_audio]:block [&_audio]:w-full [&_audio]:min-w-0">
      <audio
        controls
        preload="metadata"
        src={url}
        onError={() => setFailed(true)}
        onLoadedMetadata={() => setFailed(false)}
      />
      {failed && <Alert danger>Không thể tải audio. Kiểm tra đường dẫn tệp và cấu hình storage.</Alert>}
    </div>
  );
}

export function MediaImage({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <Alert danger>Không tải được hình minh họa. Kiểm tra đường dẫn tệp.</Alert>
  ) : (
    // Ảnh do storage cung cấp, URL không cần cấu hình domain của next/image.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="my-[14px] block max-h-[400px] max-w-full rounded-[8px] border border-solid border-[color:var(--border)] object-contain"
      src={url}
      alt="Hình minh họa của nhóm câu hỏi"
      onError={() => setFailed(true)}
    />
  );
}
