"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { foundationClasses } from "@/frontend/features/foundation/foundation-primitives";
import { FoundationThemeToggle } from "@/frontend/features/foundation/foundation-theme";
import { PassagePanel } from "@/frontend/features/student/components/workspace/passage-panel";
import { QuestionsPanel } from "@/frontend/features/student/components/workspace/questions-panel";
import { PanelDivider, useWorkspaceDisplay, WorkspaceSettings } from "@/frontend/features/student/components/workspace/workspace-display";
import type { StudentSection } from "@/frontend/features/student/types";
import { useAdminVersion } from "../client-api";
import { versionUrl, type VersionEditor } from "../client-types";
import { AdminIcon } from "../components/admin-icons";
import { Empty } from "../components/admin-ui";
import { PreviewAudio } from "../components/preview-audio";
import { PreviewHeader } from "../components/preview-header";
import { PreviewNavigation } from "../components/preview-navigation";
import { textButton, VersionLoadState } from "../components/workspace-ui";
import { useAdminPreview, type AdminPreview } from "../state/use-admin-preview";

export function AdminPreviewPage({ versionId }: { versionId: string }) {
  const questionId = useSearchParams().get("questionId");
  const resource = useAdminVersion(versionId);

  if (!resource.data) {
    return (
      <VersionLoadState
        resource={resource}
        loadingTitle="Đang tải bản xem trước…"
        backHref={versionUrl(versionId, questionId)}
        backLabel="Quay lại trình soạn"
      />
    );
  }

  return <PreviewSession key={versionId} version={resource.data} initialQuestionId={questionId} />;
}

function PreviewSession({ version, initialQuestionId }: {
  version: VersionEditor;
  initialQuestionId: string | null;
}) {
  const preview = useAdminPreview(version, initialQuestionId);
  const { listening, section, resource } = preview;
  const display = useWorkspaceDisplay();

  return (
    <div
      data-quiet-workspace="true"
      data-workspace-mode={listening ? "listening" : "reading"}
      style={listening ? undefined : display.style}
      className="flex h-dvh min-h-[380px] min-w-0 flex-col overflow-hidden bg-[var(--background)] text-[color:var(--text)] [--question-font-size:15px] [&_[tabindex]:focus-visible]:outline-offset-[-4px]!"
    >
      <a className={foundationClasses.skipLink} href="#noi-dung-xem-truoc">Chuyển đến nội dung đề</a>
      <PreviewHeader version={version} preview={preview}>
        {listening ? <FoundationThemeToggle /> : (
          <WorkspaceSettings preferences={display.preferences} onChange={display.update} />
        )}
      </PreviewHeader>
      <main
        id="noi-dung-xem-truoc"
        tabIndex={-1}
        aria-busy={resource.loading}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey) || event.altKey) return;
          if (event.nativeEvent.isComposing || event.defaultPrevented || event.target instanceof Element && event.target.closest("dialog")) return;
          event.preventDefault();
          if (!event.repeat) preview.step(event.shiftKey ? "previous" : "next");
        }}
        className="flex min-h-0 min-w-0 flex-1 flex-col"
      >
        {listening && <PreviewAudio section={section} version={resource.data?.test_version} />}
        {section ? (
          <>
            <PreviewNavigation preview={preview} section={section} />
            <PreviewPaper key={section.id} preview={preview} section={section} display={display} />
          </>
        ) : (
          <div className="grid min-h-0 flex-1 items-center overflow-y-auto p-4">
            <div className="mx-auto w-full max-w-[620px]">
              {resource.loading ? (
                <Empty loading title="Đang tải bản xem trước…" />
              ) : resource.error ? (
                <Empty title="Chưa thể mở bản xem trước" description={resource.error} onRetry={() => void resource.refresh()} />
              ) : (
                <Empty
                  title={preview.mode ? "Phiên bản chưa có nội dung" : "Chưa bật chế độ làm bài"}
                  description={preview.mode
                    ? "Thêm phần đầu tiên trong trình soạn để xem trước đề."
                    : "Bật Thi thử hoặc Luyện tập trong cấu hình đề."}
                >
                  <Link className={textButton} href={preview.workspaceHref}>Mở trình soạn <AdminIcon name="arrow" /></Link>
                </Empty>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function PreviewPaper({ preview, section, display }: {
  preview: AdminPreview;
  section: StudentSection;
  display: ReturnType<typeof useWorkspaceDisplay>;
}) {
  const { listening, mobilePane, sectionQuestions } = preview;
  const [imageFailed, setImageFailed] = useState(false);
  const notices = [
    !listening && !section.content?.trim() && "Chưa có nội dung bài đọc.",
    !sectionQuestions.length && "Phần này chưa có câu hỏi.",
    imageFailed && "Không tải được hình minh họa trong phần này.",
  ].filter(Boolean);

  return (
    <>
      {notices.length > 0 && (
        <p role="status" className="shrink-0 bg-[var(--warning-surface)] px-4 py-2 text-[13px] text-[color:var(--warning)] sm:px-6">
          {notices.join(" ")}
        </p>
      )}
      <div
        onErrorCapture={(event) => {
          if (event.target instanceof HTMLImageElement) setImageFailed(true);
        }}
        className={[
          "min-h-0 min-w-0 flex-1 overflow-hidden",
          listening
            ? "flex justify-center px-3 py-3.5 md:px-5 md:py-4 xl:px-7 xl:py-5"
            : "flex bg-[var(--surface)] md:grid md:grid-cols-[minmax(0,var(--passage-width,50fr))_12px_minmax(0,var(--questions-width,50fr))] md:grid-rows-1",
        ].join(" ")}
      >
        {!listening && (
          <>
            <PassagePanel section={section} listening={false} mobilePane={mobilePane} />
            <PanelDivider ratio={display.preferences.ratio} onChange={(ratio) => display.update({ ratio })} />
          </>
        )}
        <QuestionsPanel
          questionsPane={preview.questionsPane}
          section={section}
          listening={listening}
          mobilePane={mobilePane}
          sectionMarks={preview.sectionMarks}
          sectionQuestions={sectionQuestions}
          activeQuestion={preview.activeQuestion}
          setActiveQuestion={preview.setActiveQuestion}
          attempt={preview.trial}
          disabled={false}
        />
      </div>
    </>
  );
}
