import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

import { afterAll, describe, expect, it } from "vitest";

import { importTestDocument } from "@/backend/content-import/import-test";

import { createUser, testSql } from "./helpers";

/** tools/test-importer output → DRAFT test, in one transaction. The fixture is original content. */
const fixture = JSON.parse(
  readFileSync(new URL("../fixtures/content-import/sample-listening.json", import.meta.url), "utf-8"),
) as { test: { title: string }; sections: { groups: { questions: { type: string }[] }[] }[]; flags: unknown[] };

const sql = testSql();
afterAll(() => sql.end());

function withTitle(title: string) {
  return { ...structuredClone(fixture), test: { ...fixture.test, title } };
}

async function testsTitled(title: string): Promise<number> {
  const rows = await sql<{ n: number }[]>`select count(*)::int as n from public.tests where title = ${title}`;
  return rows[0]?.n ?? 0;
}

describe("content import", () => {
  it("dry run checks everything and leaves nothing behind", async () => {
    const admin = await createUser(sql, "admin");
    const title = `import-dry-${randomUUID()}`;
    const result = await importTestDocument(sql, admin, withTitle(title), { dryRun: true });
    expect(result).toMatchObject({ dryRun: true, sections: 4, questions: 38 });
    expect(await testsTitled(title)).toBe(0);
  });

  it("imports a draft with every question and answer key", async () => {
    const admin = await createUser(sql, "admin");
    const title = `import-real-${randomUUID()}`;
    const result = await importTestDocument(sql, admin, withTitle(title), { dryRun: false });
    const counts = await sql<{ sections: number; questions: number; keys: number; status: string }[]>`
      select (select count(*)::int from public.sections where test_version_id = v.id) as sections,
             (select count(*)::int from public.questions q join public.question_groups g on g.id = q.question_group_id
                join public.sections s on s.id = g.section_id where s.test_version_id = v.id) as questions,
             (select count(*)::int from public.answer_keys k join public.questions q on q.id = k.question_id
                join public.question_groups g on g.id = q.question_group_id join public.sections s on s.id = g.section_id
                where s.test_version_id = v.id) as keys,
             v.status::text as status
      from public.test_versions v where v.id = ${result.versionId}
    `;
    expect(counts[0]).toEqual({ sections: 4, questions: 38, keys: 38, status: "draft" });
  });

  it("rolls back the whole test when one question is invalid", async () => {
    const admin = await createUser(sql, "admin");
    const title = `import-bad-${randomUUID()}`;
    const doc = withTitle(title);
    const last = doc.sections[3]!.groups[0]!.questions.at(-1)!;
    last.type = "NOT_A_TYPE";
    await expect(importTestDocument(sql, admin, doc, { dryRun: false })).rejects.toThrow(/question 40/);
    expect(await testsTitled(title)).toBe(0);
  });

  it("refuses a document with unresolved blocking flags", async () => {
    const admin = await createUser(sql, "admin");
    const doc = { ...withTitle(`import-flag-${randomUUID()}`), flags: [{ severity: "block", kind: "key_missing", where: "q4.answer_key" }] };
    await expect(importTestDocument(sql, admin, doc, { dryRun: true })).rejects.toThrow(/blocking flag/);
  });
});
