"use client";

import Link from "next/link";
import { useResetPassword } from "../state/use-reset-password";
import { AuthAccountLink, AuthNotice, AuthSubmitButton } from "./auth-form";
import { NewPasswordFields } from "./new-password-fields";

export function ResetPasswordForm() {
  const { state, submit, clearError } = useResetPassword();

  if (state.status === "checking") {
    return (
      <p role="status" className="m-0 text-center text-sm leading-6 text-[color:var(--text-muted)]">
        Đang kiểm tra liên kết…
      </p>
    );
  }

  if (state.status === "success") {
    return (
      <>
        <AuthNotice>Mật khẩu đã được cập nhật.</AuthNotice>
        <AuthAccountLink href="/student" label="Vào khu vực học viên" />
      </>
    );
  }

  const submitting = state.status === "submitting";

  return (
    <>
      {state.status === "invalid" ? (
        <AuthNotice danger>
          {state.message}{" "}
          <Link href="/forgot-password" className="font-medium underline! underline-offset-4">
            Yêu cầu liên kết mới
          </Link>
        </AuthNotice>
      ) : (
        <form
          method="post"
          onSubmit={submit}
          onInput={state.status === "error" ? clearError : undefined}
          aria-busy={submitting}
          className="text-sm leading-6"
        >
          {state.status === "error" && <AuthNotice danger>{state.message}</AuthNotice>}
          <NewPasswordFields
            label="Mật khẩu mới"
            readOnly={submitting}
            mismatch={state.status === "mismatch"}
            onEdit={clearError}
          />
          <AuthSubmitButton className="text-[15px]!" busy={submitting} busyLabel="Đang cập nhật…">
            Cập nhật mật khẩu
          </AuthSubmitButton>
        </form>
      )}
      <AuthAccountLink href="/login" label="Quay lại đăng nhập" />
    </>
  );
}
