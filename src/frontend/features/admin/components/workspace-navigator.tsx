"use client";

import { useEffect, useRef } from "react";
import { numberLabel } from "../client-types";
import type { AdminWorkspace } from "../state/use-admin-workspace";
import type { EditorTarget } from "../state/workspace-navigation";
import { AdminIcon } from "./admin-icons";
import { themeTransition } from "./admin-styles";
import { iconButton, scrollPane, textButton } from "./workspace-ui";

const itemButton = [
  "flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 text-left text-[13px]! font-medium!",
  "hover:bg-[var(--surface-hover)] aria-pressed:bg-[var(--secondary)] aria-pressed:text-[color:var(--on-secondary)]",
  themeTransition,
].join(" ");

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className={iconButton} type="button" aria-label={label} title={label} onClick={onClick}>
      <AdminIcon name="plus" width="17" height="17" />
    </button>
  );
}

export function WorkspaceNavigator({ editor, onSelect, onAnswerIssue, onClose }: {
  editor: AdminWorkspace;
  onSelect: (target: EditorTarget) => void;
  onAnswerIssue: () => void;
  onClose?: () => void;
}) {
  const { version, selection, target, readOnly, questionCount, totalMarks, answerIssues } = editor;
  const list = useRef<HTMLDivElement>(null);
  const hasInvalid = [...answerIssues.values()].includes("invalid");

  useEffect(() => {
    const active = list.current?.querySelector('[aria-pressed="true"]');
    active?.scrollIntoView({ block: "nearest" });
  }, [target]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-solid border-[color:var(--border)] px-4 pt-3 pb-2">
        <div className="flex min-h-9 items-center justify-between">
          <h2 className="font-semibold">Cấu trúc đề</h2>
          {onClose && (
            <button type="button" className={iconButton} aria-label="Đóng cấu trúc đề" onClick={onClose}>
              <AdminIcon name="close" />
            </button>
          )}
        </div>
        <p className="text-xs text-[color:var(--text-muted)] tabular-nums">
          {questionCount} câu hỏi · {totalMarks} điểm
        </p>
        {answerIssues.size > 0 ? (
          <button
            type="button"
            className={`${textButton} text-[color:var(--warning)]!`}
            onClick={onAnswerIssue}
            title={hasInvalid ? "Đến câu tiếp theo cần kiểm tra đáp án" : "Đến câu tiếp theo chưa có đáp án"}
          >
            <span className="size-1.5 rounded-full bg-[var(--warning)]" />
            {answerIssues.size} câu {hasInvalid ? "cần kiểm tra đáp án" : "thiếu đáp án"}
            <AdminIcon name="arrow" width="15" height="15" />
          </button>
        ) : questionCount > 0 && (
          <p className="mt-1 text-xs text-[color:var(--primary)]">Đã nhập đủ đáp án</p>
        )}
      </div>

      <div ref={list} className={`${scrollPane} flex-1 divide-y divide-[color:var(--border)] px-3 [scroll-padding-block:12px]`}>
        {version.sections.map((section) => {
          const label = `${selection.unit} ${section.order_no}`;
          return (
            <section key={section.id} className="py-2.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-pressed={target.kind === "section" && target.id === section.id}
                  title={section.title || label}
                  onClick={() => onSelect({ kind: "section", id: section.id })}
                  className={`${itemButton} font-semibold! ${selection.section?.id === section.id ? "text-[color:var(--primary)]" : ""}`}
                >
                  {label}
                  {section.numbers && (
                    <span className="ml-auto text-xs font-normal tabular-nums">{numberLabel(section.numbers)}</span>
                  )}
                </button>
                {!readOnly && (
                  <AddButton label={`Thêm nhóm vào ${label}`} onClick={() => onSelect({ kind: "group", sectionId: section.id })} />
                )}
              </div>
              {section.question_groups.map((group) => {
                const parent = { sectionId: section.id, groupId: group.id };
                return (
                  <div key={group.id} className="mt-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title={group.title || group.instruction || undefined}
                        aria-pressed={target.kind === "group" && target.id === group.id}
                        className={`${itemButton} text-[12px]! text-[color:var(--text-muted)]`}
                        onClick={() => onSelect({ kind: "group", sectionId: section.id, id: group.id })}
                      >
                        <span className="truncate">{group.title || `Nhóm ${group.order_no}`}</span>
                      </button>
                      {!readOnly && (
                        <AddButton
                          label={`Thêm câu vào nhóm ${group.order_no}, ${label}`}
                          onClick={() => onSelect({ kind: "question", ...parent })}
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 px-1 py-1">
                      {group.questions.map((question) => {
                        const active = target.kind === "question" && target.id === question.id;
                        const numbers = numberLabel(question.numbers);
                        const issue = answerIssues.get(question.id);
                        const status = issue === "invalid" ? "đáp án không hợp lệ" : issue ? "thiếu đáp án" : "đã có đáp án";
                        return (
                          <button
                            type="button"
                            key={question.id}
                            aria-label={`Câu ${numbers}, ${status}`}
                            aria-pressed={active}
                            title={`Câu ${numbers} · ${status} · ${question.content}`}
                            onClick={() => onSelect({ kind: "question", id: question.id, ...parent })}
                            className={[
                              "relative inline-grid h-9 min-w-9 place-items-center rounded-md border border-solid px-1.5 text-[13px]! font-medium! tabular-nums focus-visible:outline-offset-1!",
                              active
                                ? "border-[color:var(--primary)] bg-[var(--primary)] text-[color:var(--on-primary)]"
                                : "border-[color:var(--border)] bg-[var(--surface)] hover:border-[color:var(--primary)] hover:bg-[var(--surface-hover)]",
                              themeTransition,
                            ].join(" ")}
                          >
                            {numbers}
                            {issue && <span className={`absolute top-0.5 right-0.5 size-1.5 rounded-full ${active ? "bg-[var(--on-primary)]" : "bg-[var(--warning)]"}`} />}
                          </button>
                        );
                      })}
                      {!readOnly && !group.questions.length && (
                        <button type="button" className={textButton} onClick={() => onSelect({ kind: "question", ...parent })}>
                          Thêm câu đầu tiên
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {!readOnly && !section.question_groups.length && (
                <button type="button" className={`${textButton} ml-1.5`} onClick={() => onSelect({ kind: "group", sectionId: section.id })}>
                  Thêm nhóm câu hỏi
                </button>
              )}
            </section>
          );
        })}
      </div>
      {!readOnly && (
        <button type="button" className={`${textButton} mx-4 my-2`} onClick={() => onSelect({ kind: "section" })}>
          <AdminIcon name="plus" width="16" height="16" />
          Thêm {selection.unit.toLowerCase()}
        </button>
      )}
    </div>
  );
}
