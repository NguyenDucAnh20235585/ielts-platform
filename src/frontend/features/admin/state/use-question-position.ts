"use client";

import { useEffect } from "react";

// Keep one history entry per screen when stepping through the questions.
export function useQuestionPosition(questionId: string | null | undefined) {
  useEffect(() => {
    if (questionId === undefined) return; // Preview is still loading the selected mode.
    const url = new URL(window.location.href);
    if (url.searchParams.get("questionId") === questionId) return;

    if (questionId) url.searchParams.set("questionId", questionId);
    else url.searchParams.delete("questionId");
    // Let Next sync useSearchParams and keep the draft guard's fallback position.
    const adminHistoryIndex = window.history.state?.adminHistoryIndex;
    window.history.replaceState(adminHistoryIndex == null ? null : { adminHistoryIndex }, "", url);
  }, [questionId]);
}
