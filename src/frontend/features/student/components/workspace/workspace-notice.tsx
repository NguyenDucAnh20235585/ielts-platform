import type { ReactNode } from "react";
import { AppIcon } from "@/frontend/components/ui/icons";
import s from "../../pages/workspace.module.css";

export function WorkspaceNotice({ children, danger = false }: { children: ReactNode; danger?: boolean }) {
  return <div className={`${s.notice} ${danger ? s.errorNotice : ""}`} role={danger ? "alert" : "status"}>
    <AppIcon name="info" width="18" height="18" /><div>{children}</div>
  </div>;
}
