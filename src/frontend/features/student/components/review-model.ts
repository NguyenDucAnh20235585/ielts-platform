import type { AnswerValue, ResultPayload } from "../types";

export type ReviewEntry = ResultPayload["answers"][number];

export type ReviewContext = {
  visible: boolean;
  entries: ReadonlyMap<string, ReviewEntry>;
};

export function reviewValue(entry: ReviewEntry | undefined): AnswerValue {
  const value = entry?.your_answer;

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const data = value as Record<string, unknown>;

  if (typeof data.choice === "string") {
    return data.choice ? { choice: data.choice } : null;
  }

  if (typeof data.text === "string") {
    return data.text.trim() ? { text: data.text } : null;
  }

  if (
    Array.isArray(data.choices) &&
    data.choices.every((key) => typeof key === "string")
  ) {
    return data.choices.length
      ? { choices: data.choices as string[] }
      : null;
  }

  return null;
}

export function reviewCorrectKeys(entry: ReviewEntry | undefined): string[] {
  const value = entry?.correct_answer;

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return [];
  }

  const data = value as Record<string, unknown>;

  if (typeof data.choice === "string") return [data.choice];

  if (Array.isArray(data.choices)) {
    return data.choices.filter(
      (key): key is string => typeof key === "string"
    );
  }

  return [];
}

export function reviewVerdict(review: ReviewContext, id: string) {
  const entry = review.entries.get(id);
  const answered = reviewValue(entry) !== null;

  if (!entry) {
    return { label: "Chưa có dữ liệu", tone: "neutral" as const };
  }

  if (!review.visible || entry.score === null) {
    return {
      label: answered ? "Đã trả lời" : "Bỏ trống",
      tone: "neutral" as const
    };
  }

  if (!answered) {
    return { label: "Bỏ trống", tone: "neutral" as const };
  }

  if (entry.score >= entry.marks) {
    return { label: "Đúng", tone: "correct" as const };
  }

  if (entry.score > 0) {
    return { label: "Đúng một phần", tone: "partial" as const };
  }

  return { label: "Sai", tone: "incorrect" as const };
}

export const reviewTone = {
  correct: "text-[color:var(--primary)]",
  partial: "text-[color:var(--warning)]",
  incorrect: "text-[color:var(--danger)]",
  neutral: "text-[color:var(--text-muted)]"
};
