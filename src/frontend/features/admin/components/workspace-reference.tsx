import { useState } from "react";
import { Markdown } from "@/frontend/features/student/components/markdown";
import type { AdminSection } from "../client-types";
import type { AdminWorkspace } from "../state/use-admin-workspace";
import type { EditorTarget } from "../state/workspace-navigation";
import { AdminIcon } from "./admin-icons";
import { MediaAudio, MediaImage } from "./content-forms";
import { muted, scrollPane, textButton, workspaceTab } from "./workspace-ui";

export function WorkspaceReference({ editor, section, onSelect }: {
  editor: AdminWorkspace;
  section: AdminSection;
  onSelect: (target: EditorTarget) => void;
}) {
  const [showGroup, setShowGroup] = useState(false);
  const { selection: { group, unit }, version, readOnly } = editor;
  const reading = version.test.type === "READING";
  const groupActive = showGroup && group;
  const label = `${unit} ${section.order_no}`;
  const viewingCurrent = groupActive ? editor.target.kind === "group" : editor.target.kind === "section";

  return (
    <section className="flex h-full min-w-0 flex-col bg-[var(--surface)]" aria-label="Nội dung đã lưu">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 border-b border-solid border-[color:var(--border)] px-4">
        <div className="flex gap-3">
          <button type="button" className={workspaceTab} aria-pressed={!groupActive} onClick={() => setShowGroup(false)}>
            {label}
          </button>
          {group && (
            <button type="button" className={workspaceTab} aria-pressed={!!groupActive} onClick={() => setShowGroup(true)}>
              Nhóm {group.order_no}
            </button>
          )}
        </div>
        {viewingCurrent ? (
          <span className={muted}>Bản đã lưu</span>
        ) : (
          <button
            className={textButton}
            type="button"
            onClick={() => onSelect(groupActive
              ? { kind: "group", sectionId: section.id, id: groupActive.id }
              : { kind: "section", id: section.id })}
          >
            <AdminIcon name={readOnly ? "book" : "edit"} width="15" height="15" />
            {readOnly ? "Chi tiết" : "Chỉnh sửa"}
          </button>
        )}
      </div>
      {!reading && section.audio && (
        <div className="shrink-0 px-4 pt-3">
          <MediaAudio url={section.audio.url} />
        </div>
      )}
      <div hidden={!!groupActive} tabIndex={0} className={`${scrollPane} flex-1 px-5 py-5 leading-relaxed [overflow-wrap:anywhere] focus-visible:outline-offset-[-3px]! xl:px-7`}>
        <div className="mx-auto max-w-[76ch]">
          <h2 className={`mb-4 text-[22px] leading-snug font-semibold ${section.title ? "" : "[font-family:var(--serif)]"}`}>
            {section.title || (reading ? "Reading " : "Listening ") + label}
          </h2>
          {section.instruction && (
            <div className="mb-5 border-b border-solid border-[color:var(--border)] pb-4 text-[color:var(--text-muted)]">
              <Markdown text={section.instruction} workspace preserveLines />
            </div>
          )}
          {reading && (section.content
            ? <Markdown workspace text={section.content} passage />
            : <p className={muted}>Chưa có nội dung bài đọc.</p>)}
          {!reading && !section.audio && (
            <p className={muted}>{section.audio_object_key ? "Chưa tải được tệp âm thanh." : "Chưa gắn tệp âm thanh."}</p>
          )}
          {!reading && section.question_groups.map((item) => (
            <div key={item.id} className="mt-4 border-t border-solid border-[color:var(--border)] pt-3">
              <button className={textButton} type="button" onClick={() => onSelect({ kind: "group", id: item.id, sectionId: section.id })}>
                {item.title || `Nhóm ${item.order_no}`} <AdminIcon name="chevron" width="14" height="14" />
              </button>
              <Markdown text={item.instruction} workspace preserveLines />
            </div>
          ))}
        </div>
      </div>
      {groupActive && (
        <div key={groupActive.id} tabIndex={0} className={`${scrollPane} flex-1 space-y-4 p-5 leading-relaxed [overflow-wrap:anywhere] focus-visible:outline-offset-[-3px]!`}>
          {groupActive.title && <h2 className="text-lg font-semibold">{groupActive.title}</h2>}
          <Markdown text={groupActive.instruction} workspace preserveLines />
          <Markdown text={groupActive.content} workspace />
          {groupActive.image && <MediaImage url={groupActive.image.url} />}
          {groupActive.options?.map((option) => (
            <p key={option.key}><strong>{option.key}</strong> {option.text}</p>
          ))}
        </div>
      )}
    </section>
  );
}
