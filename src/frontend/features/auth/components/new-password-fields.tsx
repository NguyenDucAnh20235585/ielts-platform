import { useState } from "react";
import { PasswordToggle, surfaceInputClass } from "./auth-form";

const minPasswordLength = 8;

type NewPasswordFieldsProps = {
  label: string;
  readOnly: boolean;
  mismatch: boolean;
  onEdit: () => void;
};

export function NewPasswordFields({ label, readOnly, mismatch, onEdit }: NewPasswordFieldsProps) {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <div className="mb-5 grid gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <label className="font-medium" htmlFor="auth-password">{label}</label>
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
            readOnly={readOnly}
            aria-describedby="auth-password-hint"
            onInput={mismatch ? onEdit : undefined}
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
          readOnly={readOnly}
          aria-invalid={mismatch}
          aria-describedby={mismatch ? "auth-confirm-error" : undefined}
          onInput={mismatch ? onEdit : undefined}
        />
        {mismatch && (
          <p id="auth-confirm-error" role="alert" className="m-0 text-[color:var(--danger)]">
            Hai mật khẩu chưa khớp.
          </p>
        )}
      </div>
    </>
  );
}
