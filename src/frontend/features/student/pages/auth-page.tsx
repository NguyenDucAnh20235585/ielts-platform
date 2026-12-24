"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authMessage } from "@/frontend/features/auth/auth-message";
import {
  accentLinkClassName, authInputClass, AuthNotice, AuthSubmitButton, PasswordToggle, textLinkClassName, themeTransition,
} from "@/frontend/features/auth/components/auth-form";
import { AuthShell } from "@/frontend/features/auth/components/auth-shell";
import { supabaseBrowser } from "@/frontend/features/auth/supabase-browser";
import FoundationIcon from "@/frontend/features/foundation/foundation-icons";
import { errorText } from "../api";

type AuthMode = "register" | "forgot" | "reset";
const headings: Record<AuthMode, string> = {
  register: "Tạo tài khoản",
  forgot: "Quên mật khẩu?",
  reset: "Đặt mật khẩu mới",
};
const descriptions: Record<AuthMode, string> = {
  register: "Lưu tiến trình và theo dõi kết quả sau mỗi buổi luyện tập.",
  forgot: "Nhập email đã đăng ký để nhận liên kết khôi phục mật khẩu.",
  reset: "Tạo mật khẩu mới để tiếp tục luyện tập cùng Ms Chau’s IELTS.",
};

const fieldClassName = "flex min-w-0 flex-col gap-[8px]";
const labelClassName = `text-[color:var(--text)] text-[13px] font-[500] leading-[1.5] ${themeTransition}`;
const inputClassName = `${authInputClass} bg-[var(--background)] [&:-webkit-autofill]:[box-shadow:0_0_0_1000px_var(--background)_inset]`;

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

  useEffect(() => {
    let active = true;
    try {
      const supabase = supabaseBrowser();
      void supabase.auth.getSession().then(({ data, error: sessionError }) => {
        if (!active) return;
        if (mode === "reset") {
          setRecoveryReady(Boolean(data.session));
          if (!data.session || sessionError) setError("Liên kết khôi phục chưa hợp lệ hoặc đã hết hạn. Hãy yêu cầu gửi lại email.");
        }
      }).catch((err: unknown) => { if (active) setError(errorText(err)); });
    } catch (err) { void Promise.resolve().then(() => { if (active) setError(errorText(err)); }); }
    return () => { active = false; };
  }, [mode]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if ((mode === "register" || mode === "reset") && password !== confirm) { setError("Hai mật khẩu chưa khớp."); return; }
    setBusy(true); setError(null); setMessage(null);
    try {
      const supabase = supabaseBrowser();
      if (mode === "register") {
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
    <AuthShell>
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
              name={mode === "register" ? "user-plus" : "shield"}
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
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Tạo mật khẩu của bạn"
                  aria-describedby="auth-password-hint"
                />
                <PasswordToggle
                  visible={show}
                  onToggle={() => setShow(!show)}
                  controls="auth-password auth-confirm"
                />
              </div>
              <p id="auth-password-hint" className={`m-0 text-[color:var(--text-muted)] text-[11px] leading-[1.6] ${themeTransition}`}>
                Sử dụng ít nhất 8 ký tự.
              </p>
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

          <AuthSubmitButton busy={busy} disabled={!recoveryReady}>
            {mode === "register" ? "Tạo tài khoản" : mode === "forgot" ? "Gửi liên kết khôi phục" : "Cập nhật mật khẩu"}
          </AuthSubmitButton>
        </form>

        <div className={`mt-[24px] border-t border-solid border-[color:var(--border)] pt-[22px] text-center text-[color:var(--text-muted)] text-[12px] leading-[1.8] [&>a]:ml-[4px] [@media(max-width:380px)]:text-[11px] ${themeTransition}`}>
          {mode === "register" ? (
            <>Đã có tài khoản? <Link href="/login" className={accentLinkClassName}>Đăng nhập</Link></>
          ) : (
            <Link href={mode === "reset" && message ? "/student" : "/login"} className={accentLinkClassName}>
              {mode === "reset" && message ? "Vào khu vực học viên" : "Quay lại đăng nhập"}
            </Link>
          )}
        </div>
        <Link href="/" className={`${textLinkClassName} mx-auto mt-[14px] flex w-fit items-center justify-center gap-[6px] text-[color:var(--text-muted)]! text-[11px] leading-[1.8] [&:hover]:text-[color:var(--brand-accent)]!`}>
          <FoundationIcon name="arrow" className="rotate-180" width="15" height="15" />Trang chủ
        </Link>
      </section>
    </AuthShell>
  );
}
