import type { AdminQuestion } from "../client-types";

type CorrectAnswer = { choice?: string; choices?: string[]; accepted?: string[] };

// A group edit can remove an option without changing the saved key of each question.
export function readAnswerKey(question: AdminQuestion) {
  const key = question.answer_key?.correct_answer as CorrectAnswer | undefined;
  const saved = key?.choices ?? (key?.choice ? [key.choice] : []);
  const options = new Set(question.options?.map((option) => option.key));
  const choices = saved.filter((value) => options.has(value));
  const removed = saved.filter((value) => !options.has(value));

  return { choices, removed, options, accepted: key?.accepted ?? [""] };
}

export type AnswerKeyIssue = "missing" | "invalid";

export function answerKeyIssue(question: AdminQuestion): AnswerKeyIssue | null {
  if (!question.answer_key) return "missing";
  if (question.answer_format !== "TEXT" && readAnswerKey(question).removed.length) {
    return "invalid";
  }
  return null;
}
