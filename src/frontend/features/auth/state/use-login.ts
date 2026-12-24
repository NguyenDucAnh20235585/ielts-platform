"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { authMessage } from "../auth-message";
import { supabaseBrowser } from "../supabase-browser";

function studentDestination() {
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next?.startsWith("/student") || next.includes("\\")) return "/student";

  const { pathname, search, hash } = new URL(next, window.location.origin);
  return pathname === "/student" || pathname.startsWith("/student/") ? pathname + search + hash : "/student";
}

async function hasSession() {
  const { data } = await supabaseBrowser().auth.getSession();
  return Boolean(data.session);
}

export function useLogin() {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "ready" | "submitting">("checking");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void hasSession().then((signedIn) => {
      if (!active) return;
      if (signedIn) router.replace(studentDestination());
      else setStatus("ready");
    }).catch((err: unknown) => {
      if (!active) return;
      setError(err instanceof Error ? err.message : "Chưa thể kiểm tra phiên đăng nhập.");
      setStatus("ready");
    });
    return () => { active = false; };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== "ready") return;

    const fields = new FormData(event.currentTarget);
    setError(null);
    setStatus("submitting");
    try {
      const { error } = await supabaseBrowser().auth.signInWithPassword({
        email: String(fields.get("email") ?? "").trim(),
        password: String(fields.get("password") ?? ""),
      });
      if (!error) {
        router.replace(studentDestination());
        router.refresh();
        return;
      }
      setError(authMessage(error.code));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chưa thể đăng nhập. Vui lòng thử lại.");
    }
    setStatus("ready");
  }

  return { status, error, submit, clearError: () => setError(null) };
}
