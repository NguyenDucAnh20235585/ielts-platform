"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FoundationTheme } from "@/frontend/features/foundation/foundation-theme";
import { Badge } from "@/frontend/features/student/components/ui";
import { AdminIcon } from "./admin-icons";
import {
  adminControls,
  dangerButton,
  dialogSurface,
  modalFooter,
  primaryButton,
  secondaryButton,
  themeTransition,
} from "./admin-styles";

const statuses: Record<string, { label: string; colors: string }> = {
  DRAFT: { label: "Bản nháp", colors: "bg-[var(--surface-hover)] text-[color:var(--text)]" },
  PUBLISHED: { label: "Đã xuất bản", colors: "bg-[var(--primary)] text-[color:var(--on-primary)]" },
  HIDDEN: { label: "Đang ẩn", colors: "border border-solid border-[color:var(--control-border)] text-[color:var(--text)]" },
  ARCHIVED: { label: "Đã lưu trữ", colors: "bg-[var(--background)] text-[color:var(--text-muted)]" },
};

export function StatusBadge({ status }: { status: string }) {
  const entry = statuses[status];
  return (
    <span className={[
      "inline-flex w-fit items-center gap-[5px] rounded-[7px] px-[9px] py-[3px] text-[11px] font-[500] leading-[19px] whitespace-nowrap",
      "[@media(max-width:639px)]:px-[7px] [@media(max-width:639px)]:text-[10px]",
      entry?.colors ?? statuses.DRAFT.colors,
      themeTransition,
    ].join(" ")}>
      <span aria-hidden="true" className="size-[6px] shrink-0 rounded-full bg-current" />
      {entry?.label ?? status}
    </span>
  );
}

export function ModeBadges({ modes }: { modes: readonly string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-[6px]">
      {modes.map((mode) => (
        <Badge key={mode}>{mode === "MOCK" ? "Thi thử" : "Luyện tập"}</Badge>
      ))}
      {!modes.length && <span className="text-[12px] text-[color:var(--text-muted)]">Chưa bật chế độ</span>}
    </div>
  );
}

export function Alert({ children, danger = false }: { children: ReactNode; danger?: boolean }) {
  return (
    <div
      role={danger ? "alert" : "status"}
      data-admin-alert=""
      className={[
        "my-[14px] flex min-w-0 items-start gap-[10px] rounded-[10px] border border-solid px-[15px] py-[13px] font-sans text-[13px] leading-[1.8] [overflow-wrap:anywhere]",
        danger
          ? "border-[color:color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[var(--danger-surface)] text-[color:var(--danger)]"
          : "border-[color:var(--secondary)] bg-[var(--surface-hover)] text-[color:var(--on-secondary)]",
        themeTransition,
      ].join(" ")}
    >
      <AdminIcon name="info" className="mt-[3px] shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

type EmptyProps = {
  title: string;
  description?: string | null;
  loading?: boolean;
  onRetry?: () => void;
  children?: ReactNode;
};

export function Empty({ title, description, loading = false, onRetry, children }: EmptyProps) {
  return (
    <div
      role={loading ? "status" : onRetry ? "alert" : undefined}
      aria-busy={loading}
      className={[
        "flex min-h-[260px] min-w-0 flex-col items-center justify-center gap-[14px] rounded-[14px] border border-solid border-[color:var(--border)]",
        "bg-[var(--surface)] px-[24px] py-[32px] text-center font-sans text-[color:var(--text)] [overflow-wrap:anywhere]",
        "[@media(max-width:560px)]:px-[18px] [@media(max-width:560px)]:py-[24px]",
        themeTransition,
      ].join(" ")}
    >
      <span aria-hidden="true" className={`grid size-[52px] shrink-0 place-items-center rounded-[12px] bg-[var(--secondary)] text-[color:var(--on-secondary)] ${themeTransition}`}>
        {loading ? (
          <span className="size-[24px] rounded-full border-[3px] border-solid border-current border-r-transparent motion-safe:animate-spin motion-safe:[animation-duration:800ms]" />
        ) : (
          <AdminIcon name={onRetry ? "info" : "library"} width="26" height="26" />
        )}
      </span>
      <h2 className="text-[20px] font-[600] leading-[1.5] [@media(max-width:560px)]:text-[18px]">{title}</h2>
      {description && <p className="m-0 max-w-[480px] text-[13px] leading-[1.8] text-[color:var(--text-muted)]">{description}</p>}
      {onRetry && (
        <button className={primaryButton} type="button" onClick={onRetry}>
          Thử lại<AdminIcon name="replay" />
        </button>
      )}
      {children}
    </div>
  );
}

type ModalProps = {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
  wide?: boolean;
};

export function Modal({ title, description, children, onClose, busy = false, wide = false }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  if (typeof document === "undefined") return null;

  return createPortal(
    // The portal is outside the Admin layout and needs its own theme scope.
    <div className="contents [&>[data-theme]]:contents">
      <FoundationTheme>
        <dialog
          ref={dialog}
          aria-labelledby={titleId}
          aria-describedby={description ? descriptionId : undefined}
          aria-busy={busy}
          className={[
            dialogSurface,
            "m-auto max-h-[calc(100dvh_-_40px)] w-[calc(100vw_-_32px)] rounded-[14px] border border-solid border-[color:var(--border)]",
            "p-0 font-sans text-[14px] leading-[1.6] shadow-[0_24px_70px_color-mix(in_srgb,var(--text)_18%,transparent)] backdrop:backdrop-blur-[3px]",
            "[@media(max-width:560px)]:max-h-[calc(100dvh_-_24px)] [@media(max-width:560px)]:w-[calc(100vw_-_24px)] [@media(max-width:560px)]:rounded-[12px]",
            adminControls,
            wide ? "max-w-[940px]" : "max-w-[592px]",
            themeTransition,
          ].join(" ")}
          onCancel={(event) => {
            event.preventDefault();
            if (!busy) onClose();
          }}
          onClick={(event) => {
            if (busy || event.target !== event.currentTarget) return;
            const bounds = event.currentTarget.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
              onClose();
            }
          }}
        >
          <header className="flex items-start justify-between gap-[16px] px-[24px] pt-[24px] pb-[10px] [@media(max-width:560px)]:px-[18px] [@media(max-width:560px)]:pt-[20px] [@media(max-width:560px)]:pb-[8px]">
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <h2 id={titleId} className="m-0 text-[20px] font-[600] leading-[1.5] [@media(max-width:560px)]:text-[18px]">{title}</h2>
              {description && (
                <p id={descriptionId} className="mt-[4px] text-[12px] leading-[1.8] text-[color:var(--text-muted)]">{description}</p>
              )}
            </div>
            <button
              type="button"
              aria-label="Đóng hộp thoại"
              disabled={busy}
              onClick={onClose}
              className={`grid size-[36px] shrink-0 place-items-center rounded-[6px] text-[color:var(--text-muted)] enabled:hover:bg-[var(--surface-hover)] enabled:hover:text-[color:var(--brand-accent)] ${themeTransition}`}
            >
              <AdminIcon name="close" />
            </button>
          </header>
          {children}
        </dialog>
      </FoundationTheme>
    </div>,
    document.body,
  );
}

type ConfirmModalProps = {
  title: string;
  description: string;
  label: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
};

export function ConfirmModal({
  title,
  description,
  label,
  cancelLabel = "Hủy",
  danger,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const [state, setState] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null });

  async function handleConfirm() {
    setState({ busy: true, error: null });
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      setState({ busy: false, error: error instanceof Error ? error.message : "Chưa thể thực hiện thao tác." });
    }
  }

  return (
    <Modal title={title} description={description} busy={state.busy} onClose={onClose}>
      {state.error && (
        <div className="px-[24px] [@media(max-width:560px)]:px-[18px]">
          <Alert danger>{state.error}</Alert>
        </div>
      )}
      <footer className={`mt-[14px] ${modalFooter}`}>
        <button className={secondaryButton} type="button" disabled={state.busy} onClick={onClose}>{cancelLabel}</button>
        <button className={danger ? dangerButton : primaryButton} type="button" disabled={state.busy} onClick={handleConfirm}>
          {state.busy ? "Đang xử lý…" : label}
        </button>
      </footer>
    </Modal>
  );
}
