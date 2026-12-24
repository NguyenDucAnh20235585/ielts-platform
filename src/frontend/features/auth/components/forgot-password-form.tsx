"use client";

import { useForgotPassword } from "../state/use-forgot-password";
import { AuthEmailField, AuthNotice, AuthSubmitButton } from "./auth-form";

export function ForgotPasswordForm() {
  const { state, submit, reset } = useForgotPassword();
  const submitting = state.status === "submitting";
  const sent = state.status === "sent";

  return (
    <form
      method="post"
      onSubmit={submit}
      onInput={sent || state.status === "error" ? reset : undefined}
      aria-busy={submitting}
      className="text-sm leading-6"
    >
      {sent ? (
        <AuthNotice>
          Nếu email này đã được đăng ký, bạn sẽ nhận được liên kết đặt lại mật khẩu. Hãy kiểm tra cả thư mục spam.
        </AuthNotice>
      ) : state.status === "error" ? (
        <AuthNotice danger>{state.message}</AuthNotice>
      ) : (
        <p className="mt-0 mb-5 text-center text-balance text-[color:var(--text-muted)]">
          Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.
        </p>
      )}

      <AuthEmailField readOnly={submitting} />
      <AuthSubmitButton className="text-[15px]!" busy={submitting} busyLabel="Đang gửi…">
        {sent ? "Gửi lại liên kết" : "Gửi liên kết khôi phục"}
      </AuthSubmitButton>
    </form>
  );
}
