# Decisions and open issues that concern the importer

Copied on 2026-12-31 from the team's backend docs (`docs/backend/decisions.md` and `open-issues.md`, kept outside the repo).

## D-009 — Audio and images uploaded manually to R2

**Date:** 2026-09-24 · **Status:** Accepted (Q9)

- **Bucket:** Lê Hiếu (FE) creates and owns the R2 bucket.
- **Upload flow:** audio and images are uploaded manually. The admin enters the object key in `section.audio_object_key` or `group.image_object_key`.
- **Serving:** the BE turns the key into a URL — a presigned GET, or the public URL if the bucket is public (open issue OI-11).
- **Consequence:** all `/api/admin/media/*` endpoints are deferred.

## D-014 — Backend foundation libraries and conventions

**Date:** 2026-10-05 · **Status:** Accepted (W1-01)

**Libraries added** (all in the agreed stack or approved in D-008):

| Package | Version | Why |
|---|---|---|
| `postgres` | 3.4.9 | DB access with transactions (D-008). Uses `prepare: false` for the Supabase pooler. |
| `@supabase/ssr`, `@supabase/supabase-js` | 0.12.7, 2.117.2 | Reading and validating the Supabase session cookie in Route Handlers. Auth only. |
| `zod` | 4.6.5 | Request validation (Tech Stack v0.1) |
| `server-only` | 0.0.1 | Build error if server code is imported into a client component |
| `vitest` (dev) | 4.1.11 | Unit tests (Tech Stack v0.1) |

- **Vitest 4, not 5:** Vitest 5 requires `@types/node` ≥ 22, and the FE-owned `package.json` pins `@types/node` ^20. Changing that is not the BE's call.
- **npm bug:** npm 10.9.8 crashed while adding Vitest (`edgesOut` error). The lock file was produced with npm 11. `npm ci` / `npm install` with npm 10 works with the resulting lock.

**Conventions**

- Every `/api` Route Handler is wrapped in `withRoute()` (`src/server/http/route.ts`). It handles:
  - the CSRF Origin check,
  - the standard error body,
  - `Cache-Control: private, no-store` on every response.
- Session check: `supabase.auth.getUser()` on every request. It validates with the Auth server, unlike `getSession()`, which only trusts the cookie.
- Grading is a pure TypeScript module (`src/features/grading`) with no DB access. The submit service loads the data, calls `gradeAttempt()`, and saves the result in one transaction.

## D-019 — Local test importer: machine first pass, mandatory human review, draft-only import

**Date:** 2026-12-25 · **Status:** Proposed (needs the lead: new libraries under D-014, and the route to Supabase Remote in OI-29).

**Context.** The lead asked for a tool that turns scanned practice books into complete tests with the lowest possible error rate and a guide anyone can follow. The teacher does the whole job herself; budget is small and the requirement is now "everything local". Full design: `prompts/ocr-test-importer.md`; measurements: `reports/ocr-benchmark.md`.

**Decision**

1. **Local only.** No cloud model, no API key. The tool runs on the teacher's computer (Docker Desktop, `start.bat`) or with Python for developers.
2. **Two readers for answer keys.** Text layer + RapidOCR (born-digital) or RapidOCR + Tesseract (scans). Any disagreement blocks export; a key read once is a review item.
3. **Rule checks** on every test: numbers 1–40 present once, 4 parts / 3 passages, key among the options, key within the word limit, gap tokens present. A changed test is re-checked on save.
4. **A person reviews every test** in a local web app (page image beside editable fields, flags, picture crops, audio-cut confirmation). Export is refused while a blocking flag is open.
5. **Optional local AI** (Ollama, `qwen2.5` 1.5b/3b/7b chosen by RAM) adds review suggestions only, never edits; hidden on machines under 6 GB.
6. **Import is draft-only and goes through the admin services** (`npm run content:import`, one transaction, savepoints for the services' own transactions, dry run by default, local database unless `IMPORT_ALLOW_REMOTE=1`). Every admin-API rule applies; nothing is published automatically.
7. **Docling is not in the default pipeline**: on our scanned table page it recovered 0–3 of 10 gaps against 10 for the line parser, needs PyTorch and 13–27 s per page on CPU. Re-evaluate for picture/table regions later.
8. **Copyright:** books, recordings, page images, OCR text and `test.json` stay in `ocr-output/` outside the repo; repo tests use an original sample book (OI-26).

**Libraries (D-014).** Python, tool folder only: `rapidocr_onnxruntime` (OCR, bundled ONNX models), `numpy`, `pillow`, `fastapi`, `uvicorn`, `python-multipart`; dev: `pytest`, `httpx`, `reportlab`. System: Poppler, Tesseract (eng), FFmpeg. No new npm package: the TS importer uses `zod` and `postgres`, already approved.

**Consequences.** Accuracy comes from the review step, not from trusting OCR: the tool's job is to make every doubtful item visible. Getting a reviewed test onto Supabase Remote still needs OI-29.

## Open issues

| ID | Priority | Issue | Where | Owner | Proposed resolution | Status |
|---|---|---|---|---|---|---|
| OI-11 | MEDIUM | R2 bucket details are unknown: public or private, key naming, and BE credentials. | Tech Stack v0.1 | Lê Hiếu | Private bucket; BE gets **read-only** credentials for presigned GET. Key naming: `tests/<test-slug>/v<version>/section-<n>.mp3`, `…/images/<name>.png`. If the bucket is public instead, share the public base URL. | OPEN |
| OI-26 | HIGH | The test imported on Supabase Remote for verification is Cambridge IELTS 21, Test 1, Reading Passage 1 (copyrighted). `INSTRUCTIONS.md` §3 and OI-20 say seed and demo content must be original. | Supabase Remote (lead) | Lead | Use it only to verify grading internally; keep it out of the repo, seeds, screenshots, reports and any public demo; replace it with original IELTS-style content for demos. The BE tests and `npm run demo:flow` never print prompts or passages. | OPEN (2026-11-16) |
| OI-29 | MEDIUM | Reviewed tests from the local importer (D-019) can only be imported into a local database (`npm run content:import`). Three things are not decided: (1) how a test reaches Supabase Remote — a developer runs the command with `IMPORT_ALLOW_REMOTE=1`, or a new `POST /api/admin/tests/import` plus an admin-page upload; (2) uploading the 4 audio parts and the pictures to R2 (`audio_object_key`, `image_object_key` stay empty until then, so Listening drafts show "missing audio"); (3) whether real Cambridge content may be stored on the hosted site at all (OI-26). | `src/backend/content-import/`, R2 bucket (OI-11) | Lead, Khiêm (API), Lê Hiếu (bucket) | Until decided, import drafts locally only. Recommended: (1) the admin upload route, so the teacher does not need a developer; (2) upload on import with keys `tests/<test-id>/part<n>.mp3`; (3) the lead's call. | PROPOSED (2026-12-25) |
