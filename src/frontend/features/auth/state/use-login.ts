"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { MeResponse } from "@/shared/auth/me-response";
import { authMessage } from "../auth-message";
import { supabaseBrowser } from "../supabase-browser";

function destination(role: MeResponse["role"]) {
  const fallback = role === "ADMIN" ? "/admin" : "/student";
  const next = new URLSearchParams(window.location.search).get("next");

  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return fallback;
  }

  try {
    const url = new URL(next, window.location.origin);

    if (url.origin !== window.location.origin) return fallback;

    const { pathname, search, hash } = url;

    const studentRoute =
      pathname === "/student" || pathname.startsWith("/student/");

    const adminRoute =
      pathname === "/admin" || pathname.startsWith("/admin/");

    if (studentRoute || (role === "ADMIN" && adminRoute)) {
      return pathname + search + hash;
    }
  } catch {
    return fallback;
  }

  return fallback;
}

async function authenticatedDestination() {
  const response = await fetch("/api/me", {
    credentials: "same-origin",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (response.status === 401) {
    throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  }

  if (response.status === 403) {
    throw new Error("Tài khoản không có quyền truy cập. Vui lòng liên hệ người quản trị.");
  }

  if (!response.ok) {
    throw new Error("Chưa thể xác minh tài khoản. Vui lòng thử lại.");
  }

  const user: MeResponse = await response.json();

  if (user.role !== "ADMIN" && user.role !== "STUDENT") {
    throw new Error("Không xác định được quyền truy cập của tài khoản.");
  }

  return destination(user.role);
}

async function hasSession() {
  const { data, error } = await supabaseBrowser().auth.getSession();

  if (error) throw error;

  return Boolean(data.session);
}

export function useLogin() {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "ready" | "submitting">("checking");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const signedIn = await hasSession();

        if (!active) return;

        if (!signedIn) {
          setStatus("ready");
          return;
        }

        const target = await authenticatedDestination();

        if (active) {
          router.replace(target);
        }
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Chưa thể kiểm tra phiên đăng nhập."
        );

        setStatus("ready");
      }
    }

    void checkSession();

    return () => {
      active = false;
    };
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

      if (error) {
        setError(authMessage(error.code));
        setStatus("ready");
        return;
      }

      const target = await authenticatedDestination();

      router.replace(target);
      router.refresh();
      return;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Chưa thể đăng nhập. Vui lòng thử lại."
      );
    }

    setStatus("ready");
  }

  return { status, error, submit, clearError: () => setError(null) };
}
