"use client";

import { useRegister } from "../state/use-register";
import { accentLinkClassName, AuthEmailField, AuthNotice, AuthSubmitButton } from "./auth-form";
import { NewPasswordFields } from "./new-password-fields";

export function RegisterForm() {
  const { state, submit, reset } = useRegister();

  if (state.status === "confirmation") {
    return (
      <div className="text-center text-sm">
        <AuthNotice>
          Kiểm tra hộp thư <strong>{state.email}</strong> và mở liên kết xác nhận để hoàn tất đăng ký.
        </AuthNotice>
        <button
          type="button"
          className={`${accentLinkClassName} min-h-10 border-0 bg-transparent px-2`}
          onClick={reset}
        >
          Dùng email khác
        </button>
      </div>
    );
  }

  const submitting = state.status === "submitting";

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

      <NewPasswordFields
        label="Mật khẩu"
        readOnly={submitting}
        mismatch={state.status === "mismatch"}
        onEdit={reset}
      />

      <AuthSubmitButton className="text-[15px]!" busy={submitting} busyLabel="Đang tạo tài khoản…">
        Tạo tài khoản
      </AuthSubmitButton>
    </form>
  );
}
