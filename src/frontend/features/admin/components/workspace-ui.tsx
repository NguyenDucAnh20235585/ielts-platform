import Link from "next/link";
import type { useAdminVersion } from "../client-api";
import { AdminIcon } from "./admin-icons";
import { Alert, Empty } from "./admin-ui";
import { themeTransition } from "./admin-styles";

export const workspaceMarkdown =
  "[&_[data-workspace-markdown]>*+*]:mt-[12px] [&_[data-workspace-markdown]_a]:text-[color:var(--primary)]! [&_[data-workspace-markdown]_a]:underline!";
export const muted = "text-[12px] leading-[1.7] text-[color:var(--text-muted)]";
export const scrollPane =
  "min-h-0 min-w-0 overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:var(--control-border)_transparent]";

export const textButton =
  "inline-flex min-h-[34px] w-fit items-center gap-[6px] rounded-[4px] text-[12px]! font-[600]! leading-[1.6]! text-[color:var(--primary)]! hover:underline! hover:underline-offset-4";
export const iconButton = `grid size-[34px] shrink-0 place-items-center rounded-[6px] text-[color:var(--text-muted)] enabled:hover:bg-[var(--surface-hover)] enabled:hover:text-[color:var(--primary)] ${themeTransition}`;
export const tabButton = [
  "inline-flex min-h-[36px] shrink-0 items-center justify-center gap-[6px] rounded-[7px] border border-solid border-transparent px-[12px] py-[8px]",
  "text-[12px]! font-[600]! leading-[1.6]! text-[color:var(--text-muted)] enabled:hover:text-[color:var(--text)]",
  "aria-pressed:bg-[var(--secondary)] aria-pressed:text-[color:var(--on-secondary)] aria-selected:bg-[var(--secondary)] aria-selected:text-[color:var(--on-secondary)]",
  themeTransition,
].join(" ");

export const workspaceTab = [
  "inline-flex min-h-11 items-center justify-center gap-1 border-b-2 border-solid border-transparent px-1 text-[13px]! font-medium!",
  "text-[color:var(--text-muted)] hover:text-[color:var(--primary)] aria-pressed:border-[color:var(--primary)]",
  "aria-pressed:font-semibold! aria-pressed:text-[color:var(--primary)] focus-visible:outline-offset-0!",
  themeTransition,
].join(" ");

export const editorForm = [
  "mx-auto flex w-full max-w-[780px] min-w-0 flex-col gap-4 px-4 py-5 sm:px-6",
  "[&_[data-admin-alert]]:my-0 max-sm:[&_input:not([type=checkbox],[type=radio])]:text-[16px]! max-sm:[&_textarea]:text-[16px]!",
].join(" ");
export const inlineHeading =
  "flex flex-wrap items-center justify-between gap-2 text-[13px] [&>small]:text-xs [&>small]:text-[color:var(--text-muted)]";
export const optionList = "grid min-w-0 gap-2";
export const removeButton = `${iconButton} enabled:hover:bg-[var(--danger-surface)]! enabled:hover:text-[color:var(--danger)]!`;
export const fields = "flex min-w-0 flex-col gap-4";
export const field = [
  "flex min-w-0 flex-col gap-[8px] text-[13px] font-[500] [&>span]:flex [&>span]:items-center [&>span]:gap-[5px] [&_b]:text-[color:var(--danger)]",
  "[&_small]:text-xs [&_small]:font-[400] [&_small]:leading-[1.7] [&_small]:text-[color:var(--text-muted)] [&>span>small]:ml-auto",
].join(" ");
export const checkbox =
  "flex cursor-pointer items-start gap-[9px] text-[13px] leading-[1.7] [&>input]:mt-[3px] [&>input]:size-[16px] [&>input]:shrink-0 [&>input]:accent-[var(--primary)] has-[:disabled]:cursor-not-allowed";
export const ruleBox = "grid min-w-0 gap-3 border-t border-solid border-[color:var(--border)] pt-4 text-[13px] leading-relaxed [&>h3]:font-semibold [&>h4]:font-semibold";

export function VersionLoadState({ resource, loadingTitle, backHref, backLabel, message }: {
  resource: ReturnType<typeof useAdminVersion>;
  loadingTitle: string;
  backHref: string;
  backLabel: string;
  message?: string | null;
}) {
  const { loading, error, refresh } = resource;
  return (
    <main className="mx-auto grid w-[min(660px,calc(100%_-_40px))] gap-6 py-14">
      <Link className={textButton} href={backHref}>
        <AdminIcon name="back" />{backLabel}
      </Link>
      {message && <Alert>{message}. Tải lại để xem nội dung mới nhất.</Alert>}
      <Empty
        loading={loading}
        title={loading ? loadingTitle : "Chưa thể tải phiên bản"}
        description={error}
        onRetry={error ? () => void refresh() : undefined}
      />
    </main>
  );
}
