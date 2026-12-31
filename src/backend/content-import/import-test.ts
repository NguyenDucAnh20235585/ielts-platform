import "server-only";

import { z } from "zod";

import {
  answerKeyBody,
  createGroupBody,
  createQuestionBody,
  createSectionBody,
  createTestBody,
} from "@/backend/admin/request-schemas";
import type { CurrentUser } from "@/backend/auth/current-user";
import type { Sql, TransactionSql } from "@/backend/db/types";
import { ApiError } from "@/backend/http/errors";
import { createGroup, createQuestion, createSection, putAnswerKey } from "@/backend/services/admin-content";
import { createAdminTest } from "@/backend/services/admin-tests";
import { validateVersion } from "@/backend/services/admin-versions";

/**
 * Imports a reviewed `test.json` (tools/test-importer) as a new DRAFT test, through the same admin
 * services as the admin API, so every API rule applies. All of it runs in one transaction: a failure
 * leaves nothing behind, and a dry run rolls back after the last step.
 */

const option = z.object({ key: z.string(), text: z.string() });
const question = z.object({
  number: z.number().int().min(1).max(200),
  type: z.string(),
  answer_format: z.string(),
  content: z.string(),
  options: z.array(option).nullable().optional(),
  config: z.record(z.string(), z.unknown()).nullable().optional(),
  answer_key: z
    .object({
      correct_answer: z.record(z.string(), z.unknown()),
      grading_config: z.record(z.string(), z.unknown()).nullable().optional(),
      explanation: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
});
const group = z.object({
  instruction: z.string(),
  content: z.string().nullable().optional(),
  options: z.array(option).nullable().optional(),
  rules: z.record(z.string(), z.unknown()).nullable().optional(),
  image_object_key: z.string().nullable().optional(),
  questions: z.array(question).min(1),
});
const section = z.object({
  title: z.string().nullable().optional(),
  instruction: z.string().nullable().optional(),
  content: z.string().nullable().optional(),
  audio_object_key: z.string().nullable().optional(),
  groups: z.array(group).min(1),
});
const flag = z.object({ severity: z.string(), kind: z.string(), where: z.string(), resolved: z.boolean().optional() });
export const testDocument = z.object({
  test: z.object({
    title: z.string(),
    type: z.string(),
    description: z.string().nullable().optional(),
    settings: z.unknown().optional(),
  }),
  sections: z.array(section).min(1),
  flags: z.array(flag).default([]),
});
export type TestDocument = z.infer<typeof testDocument>;

export class DryRunRollback extends Error {}

/** The transaction, shaped like the pool for the services: their own `sql.begin()` becomes a savepoint. */
function nested(tx: TransactionSql): Sql {
  const call = (...args: unknown[]) => (tx as unknown as (...a: unknown[]) => unknown)(...args);
  const facade = Object.assign(call, tx as unknown as object, {
    begin: (fn: (inner: TransactionSql) => unknown) => tx.savepoint((inner) => fn(inner)),
  });
  return facade as unknown as Sql;
}

function at<T>(where: string, run: () => Promise<T>): Promise<T> {
  return run().catch((error: unknown) => {
    if (error instanceof ApiError) {
      throw new ApiError(error.code, `${where}: ${error.message}`, error.details);
    }
    if (error instanceof z.ZodError) {
      throw new Error(`${where}: ${error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
    }
    throw error;
  });
}

export type ImportResult = {
  dryRun: boolean;
  testId: string;
  versionId: string;
  sections: number;
  questions: number;
  validation: Awaited<ReturnType<typeof validateVersion>>;
};

export async function importTestDocument(
  sql: Sql,
  admin: CurrentUser,
  raw: unknown,
  options: { dryRun: boolean; allowOpenBlockFlags?: boolean },
): Promise<ImportResult> {
  const doc = testDocument.parse(raw);
  const open = doc.flags.filter((f) => f.severity === "block" && !f.resolved);
  if (open.length > 0 && !options.allowOpenBlockFlags) {
    throw new Error(`${open.length} blocking flag(s) are not resolved yet: ${open.map((f) => f.where).join(", ")}`);
  }

  let result: ImportResult | undefined;
  try {
    await sql.begin(async (tx) => {
      const db = nested(tx);
      const created = await at("test", () =>
        createAdminTest(db, admin, createTestBody.parse({
          title: doc.test.title,
          type: doc.test.type,
          description: doc.test.description ?? null,
          ...(doc.test.settings ? { settings: doc.test.settings } : {}),
        })),
      );
      const versionId = created.test_version.id;
      let questions = 0;
      for (const [s, sec] of doc.sections.entries()) {
        const where = `section ${s + 1}`;
        const sectionNode = await at(where, () =>
          createSection(db, versionId, createSectionBody.parse({
            title: sec.title ?? null,
            instruction: sec.instruction ?? null,
            content: sec.content ?? null,
            audio_object_key: sec.audio_object_key ?? null,
          })),
        );
        for (const [g, grp] of sec.groups.entries()) {
          const gWhere = `${where}, group ${g + 1} (questions ${grp.questions[0]?.number}…)`;
          const groupNode = await at(gWhere, () =>
            createGroup(db, sectionNode.id, createGroupBody.parse({
              instruction: grp.instruction,
              content: grp.content ?? null,
              options: grp.options ?? null,
              rules: grp.rules ?? null,
              image_object_key: grp.image_object_key ?? null,
            })),
          );
          for (const q of grp.questions) {
            const qWhere = `question ${q.number}`;
            const questionNode = await at(qWhere, () =>
              createQuestion(db, groupNode.id, createQuestionBody.parse({
                type: q.type,
                answer_format: q.answer_format,
                content: q.content,
                options: q.options ?? null,
                config: q.config ?? null,
              })),
            );
            if (q.answer_key) {
              const key = q.answer_key;
              await at(`${qWhere} answer key`, () =>
                putAnswerKey(db, admin, questionNode.id, answerKeyBody.parse({
                  correct_answer: key.correct_answer,
                  grading_config: key.grading_config ?? null,
                  explanation: key.explanation ?? null,
                })),
              );
            }
            questions += 1;
          }
        }
      }
      const validation = await validateVersion(db, versionId);
      result = { dryRun: options.dryRun, testId: created.test.id, versionId, sections: doc.sections.length, questions, validation };
      if (options.dryRun) {
        throw new DryRunRollback();
      }
    });
  } catch (error) {
    if (!(error instanceof DryRunRollback)) {
      throw error;
    }
  }
  if (!result) {
    throw new Error("Import produced no result.");
  }
  return result;
}
