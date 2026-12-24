"use client";

import Link from "next/link";
import { useRef } from "react";
import FoundationIcon from "./foundation-icons";
import { FoundationThemeToggle } from "./foundation-theme";
import styles from "./foundation.module.css";
import { foundationClasses } from "./foundation-primitives";

export function FoundationHeader({ accountAction = "login", minimal = false }: { accountAction?: "login" | "register"; minimal?: boolean }) {
  const aboutDialog = useRef<HTMLDialogElement>(null);
  const register = accountAction === "register";

  return (
    <header className="relative z-[1] shrink-0 [border-bottom:1px_solid_var(--border)] bg-[var(--surface)] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease,transform_180ms_ease]">
      <div className={`${foundationClasses.container} flex min-h-[72px] items-center justify-between gap-[24px] [@media(max-width:900px)_and_(width>600px)]:min-h-[62px] [@media(max-width:600px)]:min-h-[60px] [@media(max-width:600px)_and_(width>380px)]:gap-[12px] [@media(max-width:380px)]:flex-wrap [@media(max-width:380px)]:justify-center [@media(max-width:380px)]:gap-x-[18px] [@media(max-width:380px)]:gap-y-[10px] [@media(max-width:380px)]:py-[12px]`}>
        <Link href="/" className={foundationClasses.brand} aria-label="Ms Chau’s IELTS — Trang chủ">
          Ms Chau’s IELTS
        </Link>

        <nav className="flex items-center gap-[28px] [@media(max-width:900px)_and_(width>600px)]:gap-[20px] [@media(max-width:600px)_and_(width>380px)]:gap-[8px] [@media(max-width:380px)]:gap-[12px]" aria-label="Điều hướng chính">
          {!minimal && (          <button
            type="button"
            className="inline-flex min-h-[40px] items-center justify-center gap-[8px] text-[13px] leading-[1.5] whitespace-nowrap [@media(max-width:600px)]:gap-[5px] [@media(max-width:600px)]:text-[11px] border-0 px-0 py-[6px] bg-transparent text-[color:var(--text)] [&:hover]:text-[color:var(--brand-accent)] [@media(max-width:600px)]:p-0 [@media(max-width:600px)_and_(width>380px)]:w-[40px] [@media(max-width:600px)_and_(width>380px)]:[&>span]:hidden [@media(max-width:380px)]:w-auto [@media(max-width:380px)]:[&>span]:inline motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease,transform_180ms_ease]"
            aria-label="Giới thiệu"
            aria-haspopup="dialog"
            aria-controls="foundation-about"
            onClick={() => aboutDialog.current?.showModal()}
          >
            <FoundationIcon name="info" width="18" height="18" />
            <span>Giới thiệu</span>
          </button>)}
          <FoundationThemeToggle />
          {!minimal && (          <Link href={register ? "/register" : "/login?next=%2Fstudent%2Ftests"} className={`${styles.loginButton} inline-flex min-h-[40px] items-center justify-center gap-[8px] text-[13px] leading-[1.5] whitespace-nowrap [@media(max-width:600px)]:gap-[5px] [@media(max-width:600px)]:text-[11px] px-[19px] py-[8px] border border-solid border-[color:var(--primary)] rounded-[6px] bg-[var(--primary)] [&:hover]:bg-[var(--primary-hover)] [&:hover]:border-[color:var(--primary-hover)] [@media(max-width:600px)]:px-[10px] [@media(max-width:600px)]:py-[7px]`}>
            <FoundationIcon name={register ? "user-plus" : "user"} width="18" height="18" />
            <span>{register ? "Đăng ký" : "Đăng nhập"}</span>
          </Link>)}
        </nav>
      </div>

      {!minimal && (      <dialog
        ref={aboutDialog}
        id="foundation-about"
        className={`${styles.aboutDialog} w-[min(480px,calc(100%_-_40px))] max-h-[calc(100svh_-_48px)] m-auto p-0 overflow-y-auto border border-solid border-[color:var(--border)] rounded-[18px] bg-[var(--surface)] text-[color:var(--text)]`}
        aria-labelledby="foundation-about-title"
        aria-describedby="foundation-about-description"
      >
        <div className="relative pt-[60px] px-[32px] pb-[36px]">
          <form method="dialog" className="absolute top-[14px] right-[14px]">
            <button type="submit" className="grid size-[36px] place-items-center border-0 rounded-full bg-transparent text-[color:var(--primary)] [&:hover]:bg-[var(--secondary)] [&:hover]:text-[color:var(--on-secondary)] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease,transform_180ms_ease]" aria-label="Đóng giới thiệu">
              <FoundationIcon name="close" width="21" height="21" />
            </button>
          </form>
          <span className="text-[color:var(--text-muted)] text-[9px] font-[500] tracking-[2px] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease,transform_180ms_ease]">READING &amp; LISTENING PRACTICE</span>
          <h2 className="mt-[14px] mb-[22px] mx-0 [font-family:var(--serif)] text-[34px] font-[500] tracking-[-1px]" id="foundation-about-title">Ms Chau’s IELTS</h2>
          <p className="m-0 mb-[16px] text-[color:var(--text-muted)] text-[14px] leading-[1.9] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease,transform_180ms_ease]" id="foundation-about-description">
            Không gian luyện tập IELTS Reading và Listening. Chọn kỹ năng, luyện tập
            hoặc thi thử, lưu tiến trình và xem lại kết quả sau mỗi bài làm.
          </p>
          <p className="m-0 mb-[16px] text-[color:var(--text-muted)] text-[14px] leading-[1.9] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease,transform_180ms_ease]">Đăng nhập để bắt đầu buổi luyện tập và tiếp tục các bài đang làm của bạn.</p>
          <a href="mailto:mschau.ielts@gmail.com" className={`${styles.contactLink} inline-flex items-center gap-[9px] text-[12px] leading-[1.6] [&>svg]:shrink-0 [@media(max-width:600px)]:gap-[6px] [@media(max-width:600px)]:text-[10px] [@media(max-width:600px)]:[&>svg]:size-[16px] mt-[8px]`}>
            <FoundationIcon name="mail" width="19" height="19" />
            <span>mschau.ielts@gmail.com</span>
          </a>
        </div>
      </dialog>)}
    </header>
  );
}
