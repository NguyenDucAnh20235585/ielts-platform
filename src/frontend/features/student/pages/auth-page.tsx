"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/frontend/features/auth/supabase-browser";
import { FoundationFooter } from "@/frontend/features/foundation/foundation-footer";
import FoundationIcon from "@/frontend/features/foundation/foundation-icons";
import { FoundationHeader } from "@/frontend/features/foundation/foundation-interactions";
import { FoundationTheme } from "@/frontend/features/foundation/foundation-theme";
import { foundationClasses } from "@/frontend/features/foundation/foundation-primitives";
import { errorText } from "../api";

type AuthMode = "login" | "register" | "forgot" | "reset";
const headings: Record<AuthMode, string> = {
  login: "Chào mừng trở lại",
  register: "Tạo tài khoản",
  forgot: "Quên mật khẩu?",
  reset: "Đặt mật khẩu mới",
};
const descriptions: Record<AuthMode, string> = {
  login: "Đăng nhập để tiếp tục hành trình luyện IELTS của bạn.",
  register: "Lưu tiến trình và theo dõi kết quả sau mỗi buổi luyện tập.",
  forgot: "Nhập email đã đăng ký để nhận liên kết khôi phục mật khẩu.",
  reset: "Tạo mật khẩu mới để tiếp tục luyện tập cùng Ms Chau’s IELTS.",
};

const themeTransition = "motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease]";
const fieldClassName = "flex min-w-0 flex-col gap-[8px]";
const labelClassName = `text-[color:var(--text)] text-[13px] font-[500] leading-[1.5] ${themeTransition}`;
const inputClassName = [
  "block h-[48px] w-full min-w-0 rounded-[8px] border border-solid border-[color:var(--control-border)] bg-[var(--background)] py-[12px] pl-[14px]",
  "text-[color:var(--text)] text-[14px]! leading-[1.5]! caret-[var(--primary)] [@media(max-width:600px)]:text-[16px]!",
  "placeholder:text-[color:var(--text-muted)] placeholder:opacity-100 [&:hover]:border-[color:var(--brand-accent)]",
  "focus-visible:border-[color:var(--brand-accent)] focus-visible:[outline:3px_solid_var(--brand-accent)] focus-visible:[outline-offset:2px]",
  "[&:-webkit-autofill]:[-webkit-text-fill-color:var(--text)] [&:-webkit-autofill]:[box-shadow:0_0_0_1000px_var(--background)_inset]",
  themeTransition,
].join(" ");
const textLinkClassName = `font-[500] underline-offset-[4px] [&:hover]:underline! ${themeTransition}`;
const accentLinkClassName = `${textLinkClassName} text-[color:var(--brand-accent)]!`;

function AuthNotice({ children, danger = false }: { children: ReactNode; danger?: boolean }) {
  return (
    <div
      className={[
        "mb-[22px] flex items-start gap-[10px] rounded-[8px] border border-solid px-[14px] py-[12px] text-[13px] leading-[1.7] [overflow-wrap:anywhere]",
        danger
          ? "border-[color:var(--danger)] bg-[var(--danger-surface)] text-[color:var(--danger)]"
          : "border-[color:var(--border)] bg-[var(--secondary)] text-[color:var(--on-secondary)]",
        themeTransition,
      ].join(" ")}
      role={danger ? "alert" : "status"}
    >
      <FoundationIcon name={danger ? "info" : "check"} className="mt-[2px] shrink-0" width="19" height="19" />
      <p className="m-0">{children}</p>
    </div>
  );
}
function authMessage(code: string | undefined) {
  return ({ invalid_credentials: "Email hoặc mật khẩu chưa đúng.", email_not_confirmed: "Bạn cần xác nhận email trước khi đăng nhập.",
    user_already_exists: "Email này đã có tài khoản. Hãy đăng nhập.", weak_password: "Mật khẩu chưa đủ mạnh. Hãy thử mật khẩu khác.",
    over_email_send_rate_limit: "Vui lòng chờ một chút trước khi yêu cầu gửi email lại.", otp_expired: "Liên kết đã hết hạn. Hãy yêu cầu một liên kết mới." } as Record<string, string>)[code ?? ""] ?? "Chưa thể xử lý yêu cầu. Kiểm tra thông tin và thử lại.";
}
export function AuthPage({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [recoveryReady, setRecoveryReady] = useState(mode !== "reset");
  function nextRoute() {
    const value = new URLSearchParams(window.location.search).get("next");
    return value?.startsWith("/student") && !value.includes("\\") ? value : "/student";
  }
  useEffect(() => {
    let active = true;
    try {
      const supabase = supabaseBrowser();
      void supabase.auth.getSession().then(({ data, error: sessionError }) => {
        if (!active) return;
        if (mode === "reset") {
          setRecoveryReady(Boolean(data.session));
          if (!data.session || sessionError) setError("Liên kết khôi phục chưa hợp lệ hoặc đã hết hạn. Hãy yêu cầu gửi lại email.");
        } else if (data.session && mode === "login") {
          const value = new URLSearchParams(window.location.search).get("next");
          router.replace(value?.startsWith("/student") && !value.includes("\\") ? value : "/student");
        }
      }).catch((err: unknown) => { if (active) setError(errorText(err)); });
    } catch (err) { void Promise.resolve().then(() => { if (active) setError(errorText(err)); }); }
    return () => { active = false; };
  }, [mode, router]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if ((mode === "register" || mode === "reset") && password !== confirm) { setError("Hai mật khẩu chưa khớp."); return; }
    setBusy(true); setError(null); setMessage(null);
    try {
      const supabase = supabaseBrowser();
      if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) { setError(authMessage(authError.code)); return; }
        router.replace(nextRoute()); router.refresh();
      } else if (mode === "register") {
        const { data, error: authError } = await supabase.auth.signUp({ email: email.trim(), password,
          options: { emailRedirectTo: window.location.origin + "/login" } });
        if (authError) { setError(authMessage(authError.code)); return; }
        if (data.session) { router.replace("/student"); router.refresh(); }
        else setMessage("Kiểm tra hộp thư và mở liên kết xác nhận email để hoàn tất đăng ký.");
      } else if (mode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + "/reset-password" });
        if (authError) { setError(authMessage(authError.code)); return; }
        setMessage("Nếu email có tài khoản, bạn sẽ nhận được liên kết đặt lại mật khẩu.");
      } else {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) { setError(authMessage(authError.code)); return; }
        setMessage("Mật khẩu đã được cập nhật. Bạn có thể tiếp tục vào khu vực học viên.");
      }
    } catch (err) { setError(errorText(err)); }
    finally { setBusy(false); }
  }
  return (
    <FoundationTheme>
      <a className={foundationClasses.skipLink} href="#noi-dung-tai-khoan">Chuyển đến nội dung chính</a>
      <FoundationHeader accountAction={mode === "login" ? "register" : "login"} />

      <main
        id="noi-dung-tai-khoan"
        className={[
          "relative isolate grid flex-1 place-items-center overflow-clip px-[24px] py-[48px]",
          "[@media(max-width:600px)_and_(width>380px)]:[padding:32px_20px] [@media(max-width:380px)]:[padding:24px_16px]",
        ].join(" ")}
        tabIndex={-1}
      >
        <span className={`${foundationClasses.corner} ${foundationClasses.cornerTop}`} aria-hidden="true" />
        <span className={`${foundationClasses.corner} ${foundationClasses.cornerBottom}`} aria-hidden="true" />

        <section
          className={[
            "w-full max-w-[480px] rounded-[18px] border border-solid border-[color:var(--border)] bg-[var(--surface)] px-[36px] pt-[32px] pb-[24px] text-[color:var(--text)]",
            "[@media(max-width:600px)]:rounded-[14px] [@media(max-width:600px)]:pt-[28px] [@media(max-width:600px)]:pb-[22px]",
            "[@media(max-width:600px)_and_(width>380px)]:px-[24px] [@media(max-width:380px)]:px-[20px]",
            themeTransition,
          ].join(" ")}
          aria-labelledby="auth-heading"
        >
          <div className="mb-[26px] text-center [@media(max-width:600px)]:mb-[24px]">
            <span className={`mx-auto mb-[18px] grid size-[48px] place-items-center rounded-[12px] border border-solid border-[color:var(--border)] bg-[var(--secondary)] text-[color:var(--on-secondary)] ${themeTransition}`}>
              <FoundationIcon
                name={mode === "forgot" || mode === "reset" ? "shield" : mode === "register" ? "user-plus" : "book"}
                width="26"
                height="26"
              />
            </span>
            <p className={`m-0 mb-[12px] text-[color:var(--text-muted)] text-[9px] font-[500] tracking-[2.2px] leading-[1.8] [@media(max-width:380px)]:text-[8px] [@media(max-width:380px)]:tracking-[1.6px] ${themeTransition}`}>
              READING &amp; LISTENING PRACTICE
            </p>
            <h1 id="auth-heading" className="m-0 text-balance font-sans text-[clamp(26px,3vw,32px)] font-[700] tracking-[-0.6px] leading-[1.4] [@media(max-width:380px)]:text-[26px]">
              {headings[mode]}
            </h1>
            <p className={`mx-auto mt-[12px] mb-0 max-w-[340px] text-pretty text-[color:var(--text-muted)] text-[13px] leading-[1.8] ${themeTransition}`}>
              {descriptions[mode]}
            </p>
          </div>

          {error && <AuthNotice danger>{error}</AuthNotice>}
          {message && <AuthNotice>{message}</AuthNotice>}

          <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-[18px]" aria-busy={busy}>
            {mode !== "reset" && (
              <div className={fieldClassName}>
                <label className={labelClassName} htmlFor="auth-email">Email</label>
                <input
                  className={`${inputClassName} pr-[14px]`}
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Nhập email của bạn"
                />
              </div>
            )}

            {mode !== "forgot" && (
              <div className={fieldClassName}>
                <label className={labelClassName} htmlFor="auth-password">{mode === "reset" ? "Mật khẩu mới" : "Mật khẩu"}</label>
                <div className="relative">
                  <input
                    className={`${inputClassName} pr-[60px]`}
                    id="auth-password"
                    name="password"
                    type={show ? "text" : "password"}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    required
                    minLength={mode === "login" ? undefined : 8}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={mode === "login" ? "Nhập mật khẩu" : "Tạo mật khẩu của bạn"}
                    aria-describedby={mode === "login" ? undefined : "auth-password-hint"}
                  />
                  <button
                    type="button"
                    className={[
                      "absolute top-[4px] right-[4px] grid h-[40px] w-[44px] place-items-center rounded-[5px] border-0 bg-transparent p-0 text-[color:var(--text-muted)]",
                      "[&:hover]:bg-[var(--secondary)] [&:hover]:text-[color:var(--on-secondary)] focus-visible:[outline-offset:1px]!",
                      themeTransition,
                    ].join(" ")}
                    onClick={() => setShow(!show)}
                    aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    aria-pressed={show}
                    aria-controls={mode === "register" || mode === "reset" ? "auth-password auth-confirm" : "auth-password"}
                  >
                    <FoundationIcon name={show ? "eye-off" : "eye"} width="19" height="19" />
                  </button>
                </div>
                {mode !== "login" && (
                  <p id="auth-password-hint" className={`m-0 text-[color:var(--text-muted)] text-[11px] leading-[1.6] ${themeTransition}`}>
                    Sử dụng ít nhất 8 ký tự.
                  </p>
                )}
              </div>
            )}

            {(mode === "register" || mode === "reset") && (
              <div className={fieldClassName}>
                <label className={labelClassName} htmlFor="auth-confirm">Xác nhận mật khẩu</label>
                <input
                  className={`${inputClassName} pr-[14px]`}
                  id="auth-confirm"
                  name="confirmPassword"
                  type={show ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  placeholder="Nhập lại mật khẩu"
                />
              </div>
            )}

            {mode === "login" && (
              <Link href="/forgot-password" className={`${accentLinkClassName} -mt-[4px] self-end text-[12px] leading-[1.7]`}>
                Quên mật khẩu?
              </Link>
            )}

            <button
              className={[
                "inline-flex min-h-[48px] w-full items-center justify-center gap-[10px] rounded-[8px] border border-solid border-[color:var(--primary)] bg-[var(--primary)] px-[16px] py-[12px]",
                "text-[color:var(--on-primary)] text-[13px]! font-[600]! leading-[1.6]! [&>svg]:shrink-0",
                "[&:hover:not(:disabled)]:border-[color:var(--primary-hover)] [&:hover:not(:disabled)]:bg-[var(--primary-hover)] disabled:cursor-not-allowed! disabled:opacity-[0.65]",
                themeTransition,
              ].join(" ")}
              type="submit"
              disabled={busy || !recoveryReady}
            >
              {busy ? "Đang xử lý…" : mode === "login" ? "Đăng nhập" : mode === "register" ? "Tạo tài khoản" : mode === "forgot" ? "Gửi liên kết khôi phục" : "Cập nhật mật khẩu"}
              {busy ? (
                <span className="size-[17px] shrink-0 rounded-full border-2 border-solid border-current border-r-transparent motion-safe:animate-spin motion-safe:[animation-duration:800ms]" aria-hidden="true" />
              ) : <FoundationIcon name="arrow" width="18" height="18" />}
            </button>
          </form>

          <div className={`mt-[24px] border-t border-solid border-[color:var(--border)] pt-[22px] text-center text-[color:var(--text-muted)] text-[12px] leading-[1.8] [&>a]:ml-[4px] [@media(max-width:380px)]:text-[11px] ${themeTransition}`}>
            {mode === "login" ? <>Chưa có tài khoản? <Link href="/register" className={accentLinkClassName}>Đăng ký</Link></>
              : mode === "register" ? <>Đã có tài khoản? <Link href="/login" className={accentLinkClassName}>Đăng nhập</Link></>
                : <Link href={mode === "reset" && message ? "/student" : "/login"} className={accentLinkClassName}>
                  {mode === "reset" && message ? "Vào khu vực học viên" : "Quay lại đăng nhập"}
                </Link>}
          </div>
          <Link href="/" className={`${textLinkClassName} mx-auto mt-[14px] flex w-fit items-center justify-center gap-[6px] text-[color:var(--text-muted)]! text-[11px] leading-[1.8] [&:hover]:text-[color:var(--brand-accent)]!`}>
            <FoundationIcon name="arrow" className="rotate-180" width="15" height="15" />Trang chủ
          </Link>
        </section>
      </main>

      <FoundationFooter />
    </FoundationTheme>
  );
}
