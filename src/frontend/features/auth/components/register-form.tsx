"use client";

import { useState } from "react";
import { useRegister } from "../state/use-register";
import {
  accentLinkClassName, AuthEmailField, AuthNotice, AuthSubmitButton, PasswordToggle, surfaceInputClass,
} from "./auth-form";

const minPasswordLength = 8;

export function RegisterForm() {
  const { state, submit, reset } = useRegister();
  const [visible, setVisible] = useState(false);

  if (state.status === "confirmation") {
    return (
      <div className="text-center text-sm">
        <AuthNotice>
          Kiểm tra hộp thư <strong>{state.email}</strong> và mở liên kết xác nhận để hoàn tất đăng ký.
        </AuthNotice>
        <button
          type="button"
          className={`${accentLinkClassName} min-h-10 border-0 bg-transparent px-2`}
          onClick={() => {
            setVisible(false);
            reset();
          }}
        >
          Dùng email khác
        </button>
      </div>
    );
  }

  const submitting = state.status === "submitting";
  const mismatch = state.status === "mismatch";

  return (
    <form
      method="post"
      onSubmit={submit}
      onInput={state.status === "error" ? reset : undefined}
      aria-busy={submitting}
      className="text-sm leading-6"
    >
      {state.status === "error" && <AuthNotice danger>{state.message}</AuthNotice>}

      <AuthEmailField readOnly={submitting} />

      <div className="mb-5 grid gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <label className="font-medium" htmlFor="auth-password">Mật khẩu</label>
          <span id="auth-password-hint" className="text-[13px] text-[color:var(--text-muted)]">
            Ít nhất {minPasswordLength} ký tự
          </span>
        </div>
        <div className="relative">
          <input
            id="auth-password"
            className={`${surfaceInputClass} pr-14`}
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={minPasswordLength}
            readOnly={submitting}
            aria-describedby="auth-password-hint"
            onInput={mismatch ? reset : undefined}
          />
          <PasswordToggle
            visible={visible}
            onToggle={() => setVisible(!visible)}
            controls="auth-password auth-confirm"
          />
        </div>
      </div>

      <div className="mb-6 grid gap-2">
        <label className="font-medium" htmlFor="auth-confirm">Xác nhận mật khẩu</label>
        <input
          id="auth-confirm"
          className={`${surfaceInputClass} pr-3.5 aria-invalid:border-[color:var(--danger)]`}
          name="confirmPassword"
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          required
          minLength={minPasswordLength}
          readOnly={submitting}
          aria-invalid={mismatch}
          aria-describedby={mismatch ? "auth-confirm-error" : undefined}
          onInput={mismatch ? reset : undefined}
        />
        {mismatch && (
          <p id="auth-confirm-error" role="alert" className="m-0 text-[color:var(--danger)]">
            Hai mật khẩu chưa khớp.
          </p>
        )}
      </div>

      <AuthSubmitButton className="text-[15px]!" busy={submitting} busyLabel="Đang tạo tài khoản…">
        Tạo tài khoản
      </AuthSubmitButton>
    </form>
  );
}
