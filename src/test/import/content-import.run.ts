import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import postgres from "postgres";
import { afterAll, it } from "vitest";

import type { CurrentUser } from "@/backend/auth/current-user";
import { importTestDocument } from "@/backend/content-import/import-test";

/**
 * `npm run content:import` — imports reviewed test.json files as DRAFT tests (tools/test-importer).
 *
 *   IMPORT_FILE            a test.json, a folder (every <sub>/test.json in it, e.g. ocr-output/_ready),
 *                          or several paths separated by ";" (required)
 *   IMPORT_DRY_RUN         1 (default) = check everything and roll back; 0 = really import
 *   IMPORT_ADMIN_EMAIL     admin account recorded as author (default: the first admin)
 *   IMPORT_DATABASE_URL    target database for this run only (default: DATABASE_URL from the env files)
 *   IMPORT_ALLOW_REMOTE    1 = allow a non-local database (only with the lead's approval)
 *   IMPORT_ALLOW_DUPLICATE 1 = import even if a test with the same title exists
 */

const env = process.env;
const url = env.IMPORT_DATABASE_URL || env.DATABASE_URL || "";
const host = /@([^:/?]+)/.exec(url)?.[1] ?? "?";
const local = host === "127.0.0.1" || host === "localhost";
if (!url) throw new Error("DATABASE_URL is not set (.env.local) and IMPORT_DATABASE_URL is empty.");
if (!local && env.IMPORT_ALLOW_REMOTE !== "1") throw new Error(`Refusing the non-local database ${host} (IMPORT_ALLOW_REMOTE=1 needs the lead's approval).`);
if (!env.IMPORT_FILE) throw new Error("Set IMPORT_FILE to a test.json, a folder of exported tests, or paths separated by ';'.");

function filesFrom(spec: string): string[] {
  return spec.split(";").map((s) => s.trim()).filter(Boolean).flatMap((path) => {
    if (!existsSync(path)) throw new Error(`Not found: ${path}`);
    if (!statSync(path).isDirectory()) return [path];
    const direct = join(path, "test.json");
    if (existsSync(direct)) return [direct];
    return readdirSync(path).sort().map((name) => join(path, name, "test.json")).filter((p) => existsSync(p));
  });
}

const files = filesFrom(env.IMPORT_FILE);
const dryRun = env.IMPORT_DRY_RUN !== "0";
// Supabase asks for SSL ("require") on remote connections; the local database has none.
const sql = postgres(url, { max: 2, prepare: false, ssl: local ? false : "require", onnotice: () => {}, transform: { undefined: null } });
afterAll(() => sql.end());
console.log(`Target database: ${host}${local ? " (local)" : " (REMOTE)"} · ${files.length} file(s) · ${dryRun ? "dry run" : "REAL IMPORT"}`);

async function adminAccount(): Promise<CurrentUser> {
  const rows = await sql<{ id: string; email: string | null; display_name: string | null; created_at: Date }[]>`
    select u.id, u.email, p.display_name, p.created_at
    from auth.users u join public.profiles p on p.user_id = u.id
    where p.role = 'admin' ${env.IMPORT_ADMIN_EMAIL ? sql`and lower(u.email) = lower(${env.IMPORT_ADMIN_EMAIL})` : sql``}
    order by p.created_at limit 1
  `;
  const row = rows[0];
  if (!row) throw new Error("No admin account found (see dev-setup.md §6 to grant ADMIN).");
  return { id: row.id, email: row.email, role: "ADMIN", displayName: row.display_name, createdAt: row.created_at };
}

for (const file of files) {
  it(`imports ${file}`, async () => {
    const doc = JSON.parse(readFileSync(file, "utf-8")) as { test?: { title?: string } };
    const title = doc.test?.title ?? "";
    const existing = await sql<{ n: number }[]>`select count(*)::int as n from public.tests where title = ${title}`;
    if ((existing[0]?.n ?? 0) > 0 && env.IMPORT_ALLOW_DUPLICATE !== "1") {
      throw new Error(`A test titled "${title}" already exists; skip it or set IMPORT_ALLOW_DUPLICATE=1.`);
    }
    const result = await importTestDocument(sql, await adminAccount(), doc, { dryRun, allowOpenBlockFlags: env.IMPORT_FORCE === "1" });
    const { errors, warnings } = result.validation as { errors: unknown[]; warnings: { code: string; message: string }[] };
    console.log(
      `${title}: ${dryRun ? "DRY RUN (rolled back)" : "IMPORTED as DRAFT"}, ${result.sections} sections, ${result.questions} questions` +
        (dryRun ? "" : ` — test ${result.testId}, version ${result.versionId}`) +
        `\nPublish validation: ${errors.length} error(s), ${warnings.length} warning(s)` +
        (errors.length ? `\n${JSON.stringify(errors, null, 2)}` : "") +
        warnings.map((w) => `\n  warning ${w.code}: ${w.message}`).join(""),
    );
  });
}
