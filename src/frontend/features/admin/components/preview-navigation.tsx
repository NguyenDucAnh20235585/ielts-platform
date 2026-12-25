"use client";

import { useEffect, useRef, useState } from "react";
import { QuestionButtons } from "@/frontend/features/student/components/workspace/question-navigator";
import { SectionTabs } from "@/frontend/features/student/components/workspace/section-tabs";
import { NavigatorDialog } from "@/frontend/features/student/components/workspace/workspace-dialogs";
import type { StudentSection } from "@/frontend/features/student/types";
import type { AdminPreview } from "../state/use-admin-preview";
import { AdminIcon } from "./admin-icons";
import { iconButton } from "./workspace-ui";

export function PreviewNavigation({ preview, section }: { preview: AdminPreview; section: StudentSection }) {
  const { listening, sections, sectionQuestions, activeQuestion, trial, goTo } = preview;
  const { previous, next, nextMarked, markedCount } = preview;
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const numbers = useRef<HTMLElement>(null);
  const total = preview.resource.data?.test_version.question_count ?? 0;

  function closeOverview() {
    dialog.current?.close();
    setOpen(false);
  }

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  useEffect(() => {
    tabs.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [section.id]);

  useEffect(() => {
    numbers.current?.querySelector('[aria-current="step"]')?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [section.id, activeQuestion, markedCount]);

  return (
    <>
      <div className={listening
        ? "contents"
        : "contents min-[1101px]:flex min-[1101px]:shrink-0 min-[1101px]:items-center min-[1101px]:gap-4 min-[1101px]:border-b min-[1101px]:border-solid min-[1101px]:border-[color:var(--border)] min-[1101px]:px-5"
      }>
        <div ref={tabs} className={listening
          ? "min-w-0 shrink-0"
          : "min-w-0 shrink-0 max-[1101px]:border-b max-[1101px]:border-solid max-[1101px]:border-[color:var(--border)] max-[1101px]:px-3 min-[1101px]:max-w-[42%]"
        }>
          <SectionTabs
            listening={listening}
            sections={sections}
            section={section}
            answers={trial.answers}
            sectionAnswered={preview.sectionAnswered}
            sectionMarks={preview.sectionMarks}
            mobilePane={preview.mobilePane}
            setMobilePane={preview.setMobilePane}
            goTo={goTo}
          />
        </div>

        <div className={[
          "order-last flex min-w-0 items-center gap-1 sm:gap-2",
          listening ? `${dock} justify-center` : `${dock} justify-center min-[1101px]:justify-end min-[1101px]:flex-1 min-[1101px]:border-0 min-[1101px]:bg-transparent min-[1101px]:p-0`,
        ].join(" ")}>
          <button
            className={iconButton}
            type="button"
            aria-label="Câu trước"
            title="Câu trước (Ctrl/⌘ + Shift + Enter)"
            aria-keyshortcuts="Control+Shift+Enter Meta+Shift+Enter"
            disabled={!previous}
            onClick={() => preview.step("previous")}
          >
            <AdminIcon name="back" width="18" height="18" />
          </button>
          <nav
            ref={numbers}
            aria-label="Câu hỏi trong phần này"
            className="flex min-w-0 items-center gap-2 overflow-x-auto scroll-px-2 p-2 [scrollbar-width:thin] [scrollbar-color:var(--control-border)_transparent]"
          >
            <QuestionButtons
              questions={sectionQuestions}
              answers={trial.answers}
              flags={trial.flags}
              current={activeQuestion}
              onGo={(question) => goTo(section, question)}
              variant={listening ? "listening" : "reading"}
            />
          </nav>
          <button
            className={iconButton}
            type="button"
            aria-label="Câu sau"
            title="Câu sau (Ctrl/⌘ + Enter)"
            aria-keyshortcuts="Control+Enter Meta+Enter"
            disabled={!next}
            onClick={() => preview.step("next")}
          >
            <AdminIcon name="arrow" width="18" height="18" />
          </button>
          {nextMarked && (
            <button
              type="button"
              className={`${navAction} text-[color:var(--warning)]`}
              title="Đến câu đánh dấu tiếp theo"
              aria-label={`Đến câu đánh dấu tiếp theo, ${markedCount} câu đã đánh dấu`}
              onClick={() => goTo(nextMarked.section, nextMarked.question)}
            >
              <AdminIcon name="flag" width="16" height="16" />{markedCount}
            </button>
          )}
          <button
            type="button"
            className={`${navAction} text-[color:var(--primary)]`}
            title="Mở bảng câu hỏi"
            aria-label={`Mở bảng câu hỏi, đã trả lời ${preview.answered} trên ${total} câu`}
            aria-haspopup="dialog"
            disabled={!total}
            onClick={() => setOpen(true)}
          >
            <AdminIcon name="questions" width="17" height="17" />
            <span className="hidden sm:inline">Bảng câu hỏi</span>
            <span>{preview.answered}/{total}</span>
          </button>
        </div>
      </div>

      {open && (
        <NavigatorDialog
          navigatorDialog={dialog}
          setNavigatorOpen={(value) => { if (!value) closeOverview(); }}
          sections={sections}
          listening={listening}
          attempt={trial}
          activeQuestion={activeQuestion}
          goTo={(target, question) => {
            closeOverview();
            goTo(target, question);
          }}
        />
      )}
    </>
  );
}

const dock = "shrink-0 border-t border-solid border-[color:var(--border)] bg-[var(--surface)] px-2 pt-1 pb-[max(4px,env(safe-area-inset-bottom))] sm:px-5";
const navAction = "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-semibold tabular-nums hover:bg-[var(--surface-hover)]";
