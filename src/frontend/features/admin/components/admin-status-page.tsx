import Link from "next/link";
import { FoundationFooter } from "@/frontend/features/foundation/foundation-footer";
import { foundationClasses } from "@/frontend/features/foundation/foundation-primitives";
import { FoundationTheme, FoundationThemeToggle } from "@/frontend/features/foundation/foundation-theme";
import { AdminIcon } from "./admin-icons";

const messages = {
  loading: {
    title: "Đang mở khu vực quản trị…",
    description: "Vui lòng chờ trong giây lát.",
  },
  forbidden: {
    title: "Bạn không có quyền quản trị",
    description: "Khu vực này chỉ dành cho tài khoản có vai trò Admin.",
  },
};

type AdminStatusProps =
  | { status: keyof typeof messages }
  | { status: "error"; title: string; description: string; onRetry: () => void };

const themeTransition = "motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]";
const actionClassName = [
  "mt-[6px] inline-flex min-h-[44px] items-center justify-center gap-[9px] rounded-[8px] border border-solid border-[color:var(--primary)]",
  "bg-[var(--primary)] px-[18px] py-[11px] text-[color:var(--on-primary)]! text-[12px]! font-[600]! leading-[1.6]!",
  "[&:hover]:border-[color:var(--primary-hover)] [&:hover]:bg-[var(--primary-hover)]",
  themeTransition,
].join(" ");

export function AdminStatusPage(props: AdminStatusProps) {
  const loading = props.status === "loading";
  const { title, description } = props.status === "error" ? props : messages[props.status];

  return (
    <FoundationTheme>
      <a href="#admin-status" className={foundationClasses.skipLink}>Chuyển đến nội dung chính</a>
      <header className={`shrink-0 border-b border-solid border-[color:var(--border)] bg-[var(--surface)] ${themeTransition}`}>
        <div className={`${foundationClasses.container} flex min-h-[72px] items-center justify-between gap-[12px] [@media(max-width:600px)]:min-h-[64px]`}>
          <Link href="/" className={foundationClasses.brand} aria-label="Ms Chau’s IELTS — Trang chủ">
            Ms Chau’s IELTS
          </Link>
          <FoundationThemeToggle />
        </div>
      </header>

      <main
        id="admin-status"
        tabIndex={-1}
        className="relative isolate grid flex-1 place-items-center overflow-clip px-[24px] py-[56px] font-sans [@media(max-width:600px)]:px-[18px] [@media(max-width:600px)]:py-[36px]"
      >
        <span aria-hidden="true" className={`${foundationClasses.corner} ${foundationClasses.cornerTop}`} />
        <span aria-hidden="true" className={`${foundationClasses.corner} ${foundationClasses.cornerBottom}`} />
        <section
          aria-labelledby="admin-status-heading"
          aria-busy={loading}
          className={[
            "flex w-full max-w-[520px] min-w-0 flex-col items-center gap-[12px] rounded-[16px] border border-solid border-[color:var(--border)]",
            "bg-[var(--surface)] px-[28px] py-[40px] text-center [@media(max-width:600px)]:px-[20px] [@media(max-width:600px)]:py-[32px]",
            themeTransition,
          ].join(" ")}
        >
          <span
            aria-hidden="true"
            className={[
              "grid size-[48px] place-items-center rounded-[12px]",
              props.status === "error"
                ? "bg-[var(--danger-surface)] text-[color:var(--danger)]"
                : "bg-[var(--secondary)] text-[color:var(--on-secondary)]",
              themeTransition,
            ].join(" ")}
          >
            {loading ? (
              <span className="size-[22px] rounded-full border-2 border-solid border-current border-r-transparent motion-safe:animate-spin motion-safe:[animation-duration:800ms]" />
            ) : (
              <AdminIcon name={props.status === "forbidden" ? "shield" : "info"} width="24" height="24" />
            )}
          </span>
          <div className="grid max-w-full gap-[10px] [overflow-wrap:anywhere]" role={loading ? "status" : "alert"}>
            <h1 id="admin-status-heading" className="m-0 text-[color:var(--text)]! text-[23px]! font-[600]! tracking-[-0.4px]! leading-[1.5]! [@media(max-width:600px)]:text-[20px]!">
              {title}
            </h1>
            <p className="m-0 max-w-[380px] text-[color:var(--text-muted)] text-[12px] leading-[1.9]">{description}</p>
          </div>
          {props.status === "error" && (
            <button type="button" className={actionClassName} onClick={props.onRetry}>
              Thử lại<AdminIcon name="replay" width="16" height="16" />
            </button>
          )}
          {props.status === "forbidden" && (
            <Link href="/student" className={actionClassName}>
              Vào khu vực học viên<AdminIcon name="arrow" width="17" height="17" />
            </Link>
          )}
        </section>
      </main>
      <FoundationFooter />
    </FoundationTheme>
  );
}
