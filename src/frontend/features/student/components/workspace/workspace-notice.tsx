import type { ReactNode } from "react";
import { AppIcon } from "@/frontend/components/ui/icons";


export function WorkspaceNotice({ children, danger = false }: { children: ReactNode; danger?: boolean }) {
  return <div className={[
    "flex min-w-0 items-start gap-[10px] rounded-[9px] border border-solid px-4 py-3 text-[13px] font-normal leading-[1.6] max-[768px]:px-3 max-[768px]:py-[11px] [&>svg]:mt-[2px] motion-safe:[[data-theme-ready=true]_&]:transition-colors duration-[180ms] ease-[ease]",
    danger
      ? "border-[color:var(--danger)] bg-[var(--danger-surface)] text-[color:var(--danger)]"
      : "border-[color:var(--border)] bg-[var(--secondary)] text-[color:var(--on-secondary)]"
  ].join(" ")} role={danger ? "alert" : "status"}>
    <AppIcon name="info" width="18" height="18" /><div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 [overflow-wrap:anywhere] [&>span]:min-w-0 [&>span]:flex-[1_1_260px]">{children}</div>
  </div>;
}
