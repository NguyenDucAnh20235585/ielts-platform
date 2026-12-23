import { TEST_MODES } from "@/shared/test/api-enums";
import { MODE_ORDER } from "@/shared/test/mode-settings";
import type { AdminGroup, AdminQuestion, AdminSection, VersionEditor } from "../client-types";
import type { resolveSelection } from "./workspace-navigation";

type SavedAnswer = NonNullable<AdminQuestion["answer_key"]> & { question_id: string };
export type SavedContent = AdminSection | AdminGroup | AdminQuestion | SavedAnswer;
export type SavedSettings = Pick<VersionEditor, "id" | "status" | "settings">;

function replaceById<T extends { id: string }>(items: T[], saved: T) {
  return items.map((item) => item.id === saved.id ? saved : item);
}

// A null result asks the caller to reload the tree, including any renumbered siblings.
export function applySavedContent(
  version: VersionEditor,
  { section, group, question }: ReturnType<typeof resolveSelection>,
  saved: SavedContent,
): VersionEditor | null {
  if (!section) return null;

  const withSection = (updated: AdminSection) => ({ ...version, sections: replaceById(version.sections, updated) });
  if ("question_groups" in saved) {
    return saved.id === section.id && saved.order_no === section.order_no ? withSection(saved) : null;
  }

  if (!group) return null;
  const withGroup = (updated: AdminGroup) =>
    withSection({ ...section, question_groups: replaceById(section.question_groups, updated) });
  if ("questions" in saved) {
    return saved.id === group.id && saved.order_no === group.order_no ? withGroup(saved) : null;
  }

  if (!question) return null;
  const withQuestion = (updated: AdminQuestion) =>
    withGroup({ ...group, questions: replaceById(group.questions, updated) });
  if ("question_id" in saved) {
    const { question_id, ...answer_key } = saved;
    return question_id === question.id ? withQuestion({ ...question, answer_key }) : null;
  }

  if (
    saved.id !== question.id || saved.order_no !== question.order_no ||
    saved.marks !== question.marks || saved.display_number !== question.display_number ||
    saved.numbers.length !== question.numbers.length ||
    saved.numbers.some((number, index) => number !== question.numbers[index])
  ) return null;
  return withQuestion(saved);
}

export function applySavedSettings(version: VersionEditor, saved: SavedSettings): VersionEditor | null {
  if (saved.id !== version.id) return null;
  const modes = MODE_ORDER.filter((mode) => saved.settings[mode].enabled).map((mode) => TEST_MODES[mode]);
  return { ...version, ...saved, modes };
}
