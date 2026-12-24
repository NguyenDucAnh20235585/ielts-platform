"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authMessage } from "../auth-message";
import { supabaseBrowser } from "../supabase-browser";

type RegisterState =
  | { status: "ready" | "submitting" | "mismatch" }
  | { status: "error"; message: string }
  | { status: "confirmation"; email: string };

export function useRegister() {
  const router = useRouter();
  const [state, setState] = useState<RegisterState>({ status: "ready" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.status === "submitting" || state.status === "confirmation") return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");

    if (password !== fields.get("confirmPassword")) {
      setState({ status: "mismatch" });
      const confirm = form.elements.namedItem("confirmPassword");
      if (confirm instanceof HTMLInputElement) confirm.focus();
      return;
    }

    setState({ status: "submitting" });
    try {
      const { data, error } = await supabaseBrowser().auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin + "/login" },
      });
      if (error) {
        setState({ status: "error", message: authMessage(error.code) });
      } else if (data.session) {
        router.replace("/student");
        router.refresh();
      } else {
        setState({ status: "confirmation", email });
      }
    } catch (err) {
      setState({
        status: "error",
        message: err instanceof Error ? err.message : "Chưa thể tạo tài khoản. Vui lòng thử lại.",
      });
    }
  }

  return { state, submit, reset: () => setState({ status: "ready" }) };
}
