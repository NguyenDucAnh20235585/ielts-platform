"use client";

import { useEffect, useState, type FormEvent } from "react";
import { authMessage } from "../auth-message";
import { supabaseBrowser } from "../supabase-browser";
import { readConfirmedPassword } from "./password-validation";

type ResetPasswordState =
  | { status: "checking" | "ready" | "mismatch" | "submitting" | "success" }
  | { status: "invalid" | "error"; message: string };

const invalidLink = {
  status: "invalid",
  message: "Liên kết khôi phục không hợp lệ hoặc đã hết hạn.",
} as const;

async function checkRecoverySession(): Promise<ResetPasswordState> {
  const { data, error } = await supabaseBrowser().auth.getSession();
  return !error && data.session ? { status: "ready" } : invalidLink;
}

export function useResetPassword() {
  const [state, setState] = useState<ResetPasswordState>({ status: "checking" });

  useEffect(() => {
    let active = true;
    void checkRecoverySession().then((result) => {
      if (active) setState(result);
    }).catch((err: unknown) => {
      if (!active) return;
      setState({
        status: "invalid",
        message: err instanceof Error ? err.message : "Chưa thể kiểm tra liên kết khôi phục.",
      });
    });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.status !== "ready" && state.status !== "mismatch" && state.status !== "error") return;

    const password = readConfirmedPassword(event.currentTarget);
    if (password === null) {
      setState({ status: "mismatch" });
      return;
    }

    setState({ status: "submitting" });
    try {
      const { error } = await supabaseBrowser().auth.updateUser({ password });
      if (!error) {
        setState({ status: "success" });
      } else if (
        error.name === "AuthSessionMissingError" || error.status === 401 ||
        error.code === "session_not_found" || error.code === "session_expired" || error.code === "otp_expired"
      ) {
        setState(invalidLink);
      } else {
        setState({ status: "error", message: authMessage(error.code) });
      }
    } catch (err) {
      setState({
        status: "error",
        message: err instanceof Error ? err.message : "Chưa thể cập nhật mật khẩu. Vui lòng thử lại.",
      });
    }
  }

  return { state, submit, clearError: () => setState({ status: "ready" }) };
}
