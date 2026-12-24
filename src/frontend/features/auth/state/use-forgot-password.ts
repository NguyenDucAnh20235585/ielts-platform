"use client";

import { useState, type FormEvent } from "react";
import { authMessage } from "../auth-message";
import { supabaseBrowser } from "../supabase-browser";

type ForgotPasswordState =
  | { status: "ready" | "submitting" | "sent" }
  | { status: "error"; message: string };

export function useForgotPassword() {
  const [state, setState] = useState<ForgotPasswordState>({ status: "ready" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.status === "submitting") return;

    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    setState({ status: "submitting" });

    try {
      const { error } = await supabaseBrowser().auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + "/reset-password",
      });
      setState(error ? { status: "error", message: authMessage(error.code) } : { status: "sent" });
    } catch (err) {
      setState({
        status: "error",
        message: err instanceof Error ? err.message : "Chưa thể gửi liên kết khôi phục. Vui lòng thử lại.",
      });
    }
  }

  return { state, submit, reset: () => setState({ status: "ready" }) };
}
