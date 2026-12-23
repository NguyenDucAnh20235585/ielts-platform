import { numberLabel, type ValidationIssue, type VersionEditor } from "../client-types";

export type WorkspaceTab = "content" | "settings" | "validation";
export type QuestionPane = "content" | "answer" | "rules";

export type EditorTarget =
  | { kind: "section"; id?: string }
  | { kind: "group"; sectionId: string; id?: string }
  | { kind: "question"; sectionId: string; groupId: string; id?: string };

export function initialTarget(version: VersionEditor, questionId: string | null): EditorTarget {
  if (questionId) {
    const entry = questionsInOrder(version).find(({ question }) => question.id === questionId);
    if (entry) return entry.target;
  }
  return { kind: "section", id: version.sections[0]?.id };
}

export function nodePath(target: EditorTarget, versionUrl: string) {
  switch (target.kind) {
    case "section":
      return target.id ? "/api/admin/sections/" + target.id : versionUrl + "/sections";
    case "group":
      return target.id ? "/api/admin/question-groups/" + target.id : "/api/admin/sections/" + target.sectionId + "/question-groups";
    case "question":
      return target.id ? "/api/admin/questions/" + target.id : "/api/admin/question-groups/" + target.groupId + "/questions";
  }
}

// Keep a multi-answer question together even when it spans several printed numbers.
export function questionsInOrder(version: VersionEditor) {
  return version.sections.flatMap((section) =>
    section.question_groups.flatMap((group) =>
      group.questions.map((question) => ({
        question,
        target: { kind: "question" as const, sectionId: section.id, groupId: group.id, id: question.id },
      })),
    ),
  );
}

export function resolveSelection(version: VersionEditor, target: EditorTarget) {
  const sectionId = target.kind === "section" ? target.id : target.sectionId;
  const groupId = target.kind === "question" ? target.groupId : target.kind === "group" ? target.id : undefined;
  const section = version.sections.find((item) => item.id === sectionId);
  const group = section?.question_groups.find((item) => item.id === groupId);
  const question = target.kind === "question" ? group?.questions.find((item) => item.id === target.id) : undefined;
  const unit = version.test.type === "READING" ? "Passage" : "Section";
  const noun = target.kind === "section" ? unit.toLowerCase() : target.kind === "group" ? "nhóm" : "câu hỏi";
  const title = target.kind === "section"
    ? section && `${unit} ${section.order_no}`
    : target.kind === "group"
      ? group && `Nhóm ${group.order_no}`
      : question && `Câu ${numberLabel(question.numbers)}`;

  return { section, group, question, unit, noun, title: title || "Thêm " + noun };
}

export function afterDeletion(version: VersionEditor, target: EditorTarget): EditorTarget {
  if (target.kind === "section") {
    return { kind: "section", id: version.sections.find((item) => item.id !== target.id)?.id };
  }
  if (target.kind === "group") return { kind: "section", id: target.sectionId };
  const { group } = resolveSelection(version, target);
  const questions = group?.questions ?? [];
  const index = questions.findIndex((item) => item.id === target.id);
  const neighbor = questions[index + 1] ?? questions[index - 1];
  return neighbor
    ? { ...target, id: neighbor.id }
    : { kind: "group", id: target.groupId, sectionId: target.sectionId };
}

export function issueTarget(version: VersionEditor, issue: ValidationIssue): EditorTarget {
  const entry = questionsInOrder(version).find(({ question }) => question.id === issue.question_id);
  if (entry) {
    const { target, question } = entry;
    if (issue.code === "MISSING_OPTIONS" && question.type !== "MCQ_SINGLE" && question.type !== "MCQ_MULTI") {
      return { kind: "group", id: target.groupId, sectionId: target.sectionId };
    }
    return target;
  }
  for (const section of version.sections) {
    const group = section.question_groups.find((item) => item.id === issue.group_id);
    if (group) return { kind: "group", id: group.id, sectionId: section.id };
  }
  return { kind: "section", id: issue.section_id ?? undefined };
}

export function issuePane(code: string): QuestionPane {
  if (["MISSING_ANSWER_KEY", "INVALID_ANSWER_KEY", "ANSWER_EXCEEDS_WORD_LIMIT"].includes(code)) return "answer";
  if (code === "MISSING_WORD_LIMIT") return "rules";
  return "content";
}
