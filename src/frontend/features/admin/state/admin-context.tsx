"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/frontend/features/auth/supabase-browser";
import { adminApi, adminError } from "../client-api";
import type { AdminUser } from "../client-types";
import { AdminStatusPage } from "../components/admin-status-page";
import { Alert, ConfirmModal } from "../components/admin-ui";
import { useDraftHistoryGuard } from "./use-draft-history-guard";

type AdminContextValue = {
  user: AdminUser;
  dirty: boolean;
  setDirty: (value: boolean) => void;
  confirmLeave: (action: () => void) => void;
  logout: () => void;
};

const Context = createContext<AdminContextValue | null>(null);

export function useAdmin() {
  const context = useContext(Context);
  if (!context) throw new Error("AdminProvider is required.");
  return context;
}

export function useDraftGuard(dirty: boolean) {
  const { setDirty } = useAdmin();
  useEffect(() => {
    setDirty(dirty);
    return () => setDirty(false);
  }, [dirty, setDirty]);
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);
  const [pending, setPending] = useState<(() => void) | null>(null);

  const confirmLeave = useCallback((action: () => void) => {
    if (dirtyRef.current) setPending((current: typeof pending) => current ?? action);
    else action();
  }, []);

  const updateDirty = useCallback((value: boolean) => {
    dirtyRef.current = value;
    setDirty(value);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const login = () => {
      updateDirty(false);
      router.replace("/login?next=" + encodeURIComponent(window.location.pathname + window.location.search));
    };
    window.addEventListener("ielts:unauthorized", login);
    void adminApi<AdminUser>("/api/me", { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setUser(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(adminError(err));
      });
    return () => {
      controller.abort();
      window.removeEventListener("ielts:unauthorized", login);
    };
  }, [revision, router, updateDirty]);

  useDraftHistoryGuard(dirty, confirmLeave);

  useEffect(() => {
    const unload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const linkClick = (event: MouseEvent) => {
      if (!dirtyRef.current || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const target = new URL(anchor.href, window.location.href);
      if (target.href === window.location.href || (target.pathname === window.location.pathname && target.search === window.location.search && target.hash)) return;
      event.preventDefault();
      event.stopPropagation();
      confirmLeave(() => {
        if (target.origin === window.location.origin) router.push(target.pathname + target.search + target.hash);
        else window.location.assign(target.href);
      });
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", linkClick, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", linkClick, true);
    };
  }, [confirmLeave, router]);

  function retrySession() {
    setError(null);
    setRevision((value) => value + 1);
  }

  function logout() {
    confirmLeave(async () => {
      try {
        const { error: authError } = await supabaseBrowser().auth.signOut();
        if (authError) {
          setError("Chưa thể đăng xuất. Vui lòng thử lại.");
          return;
        }
        router.replace("/login");
        router.refresh();
      } catch (err) {
        setError(adminError(err));
      }
    });
  }

  if (!user) {
    if (!error) return <AdminStatusPage status="loading" />;
    return (
      <AdminStatusPage
        status="error"
        title="Chưa thể mở khu vực quản trị"
        description={error}
        onRetry={retrySession}
      />
    );
  }

  if (user.role !== "ADMIN") return <AdminStatusPage status="forbidden" />;

  return (
    <Context.Provider value={{ user, dirty, setDirty: updateDirty, confirmLeave, logout }}>
      {error && (
        <Alert danger>
          {error}
          <button type="button" className="ml-[10px] text-[12px]! font-[600]! underline underline-offset-4" onClick={() => setError(null)}>
            Đóng
          </button>
        </Alert>
      )}
      {children}
      {pending && (
        <ConfirmModal
          title="Bạn có thay đổi chưa lưu"
          description="Rời mục này sẽ bỏ các thay đổi đang nhập."
          cancelLabel="Tiếp tục chỉnh sửa"
          label="Bỏ thay đổi và tiếp tục"
          danger
          onClose={() => setPending(null)}
          onConfirm={() => {
            updateDirty(false);
            pending();
          }}
        />
      )}
    </Context.Provider>
  );
}
