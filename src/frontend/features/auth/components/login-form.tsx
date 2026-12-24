"use client";

import Link from "next/link";
import { useState } from "react";
import { useLogin } from "../state/use-login";
import { accentLinkClassName, authInputClass, AuthNotice, AuthSubmitButton, PasswordToggle } from "./auth-form";

const inputClassName = `${authInputClass} bg-[var(--surface)] [&:-webkit-autofill]:[box-shadow:0_0_0_1000px_var(--surface)_inset]`;

export function LoginForm() {
  const { status, error, submit, clearError } = useLogin();
  const [visible, setVisible] = useState(false);
  const submitting = status === "submitting";

  return (
    <form
      method="post"
      onSubmit={submit}
      onInput={error ? clearError : undefined}
      aria-busy={status !== "ready"}
      className="text-sm leading-6"
    >
      {error && <AuthNotice danger>{error}</AuthNotice>}

      <div className="mb-5 grid gap-2">
        <label className="font-medium" htmlFor="auth-email">Email</label>
        <input
          id="auth-email"
          className={`${inputClassName} pr-3.5`}
          name="email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          readOnly={submitting}
        />
      </div>

      <div className="mb-6 grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-2">
        <label className="font-medium" htmlFor="auth-password">Mật khẩu</label>
        <div className="relative col-span-full row-start-2">
          <input
            id="auth-password"
            className={`${inputClassName} pr-14`}
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
            readOnly={submitting}
          />
          <PasswordToggle visible={visible} onToggle={() => setVisible(!visible)} />
        </div>
        <Link href="/forgot-password" className={`${accentLinkClassName} col-start-2 row-start-1 -my-1 py-1`}>
          Quên mật khẩu?
        </Link>
      </div>

      <AuthSubmitButton
        className="text-[15px]!"
        busy={submitting}
        busyLabel="Đang đăng nhập…"
        disabled={status === "checking"}
      >
        Đăng nhập
      </AuthSubmitButton>
    </form>
  );
}
