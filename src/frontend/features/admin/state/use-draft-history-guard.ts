"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

function historyIndex(): number | undefined {
  const { navigation } = window as Window & { navigation?: { currentEntry: { index: number } | null } };
  const index: unknown = navigation?.currentEntry?.index ?? window.history.state?.adminHistoryIndex;
  return typeof index === "number" && Number.isSafeInteger(index) && index >= 0 ? index : undefined;
}

export function useDraftHistoryGuard(dirty: boolean, confirmLeave: (action: () => void) => void) {
  const pathname = usePathname();
  const lastEntry = useRef({ pathname, index: 0 });

  useEffect(() => {
    function rememberEntry() {
      const { history, location } = window;
      const knownIndex = historyIndex();
      // Older browsers have no Navigation API. Mark existing Admin entries,
      // retaining both the App Router state and the position on filter changes.
      const last = lastEntry.current;
      const index = knownIndex ?? (last.pathname === pathname ? last.index : last.index + 1);
      if (knownIndex === undefined) {
        history.replaceState({ ...history.state, adminHistoryIndex: index }, "");
      }
      lastEntry.current = { pathname, index };
      return { index, url: new URL(location.href), state: history.state };
    }

    let editor = rememberEntry();
    if (!dirty) return;

    let blockedDelta: number | null = null;

    function askToLeave(delta: number) {
      confirmLeave(() => {
        window.removeEventListener("popstate", onPopState, true);
        window.history.go(delta);
      });
    }

    function onPopState(event: PopStateEvent) {
      const { location, history } = window;
      const index = historyIndex();
      if (blockedDelta !== null && index === editor.index && location.pathname === editor.url.pathname) {
        event.stopImmediatePropagation();
        const delta = blockedDelta;
        blockedDelta = null;
        askToLeave(delta);
        return;
      }

      if (location.pathname === editor.url.pathname && location.search === editor.url.search) {
        editor = rememberEntry();
        return;
      }

      // popstate fires after the URL changes. Keep Next from unmounting the
      // editor, return to its entry, then replay the traversal only on discard.
      event.stopImmediatePropagation();
      if (index !== undefined && index !== editor.index) {
        blockedDelta = index - editor.index;
        history.go(-blockedDelta);
      } else {
        // A legacy entry outside Admin may not have a position.
        history.pushState(editor.state, "", editor.url);
        askToLeave(-1);
      }
    }

    window.addEventListener("popstate", onPopState, true);
    return () => window.removeEventListener("popstate", onPopState, true);
  }, [confirmLeave, dirty, pathname]);
}
