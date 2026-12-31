# tools/test-importer — notes for Claude

Local, free tool that turns practice-book PDFs (Cambridge IELTS, born-digital or scanned) and their Listening
recordings into **draft** tests for this platform. The machine does the first pass; a person reviews every test
in a local review app (Vietnamese UI); reviewed tests are imported as drafts through the admin services
(`npm run content:import` at the repo root, or SQL files for the Supabase SQL Editor).

**Read first:** `docs/HANDOFF.md` (status, data outside git, next steps) → `docs/design.md` (full spec) →
`docs/decisions.md` (D-009, D-014, D-019, OI-11/26/29) → `README.md` (commands, file layout).

## Hard rules

1. **Copyright (OI-26).** Never commit, paste into chats/PRs/issues, or upload publicly: book PDFs, recordings,
   page images, OCR text, or `test.json` of real books. Results live in the output folder outside the repo
   (default `../../../ocr-output`, env `IMPORTER_OUTPUT`). Repo tests use only original content
   (`tests/fixtures/sample_book.py`, `src/test/fixtures/content-import/sample-listening.json`). Report results
   on real books as counts and metrics only.
2. **Supabase Remote:** no data, schema or migration change without the lead's approval. `content:import`
   refuses a non-local database unless `IMPORT_ALLOW_REMOTE=1`.
3. **New libraries** need the lead's approval (D-014); list them in the PR.
4. **Git (lead's rules):** split big work into logical commits; never mix code synced from other branches with
   your own feature in one commit; bring other branches in with their own commit/merge. Messages:
   `feat(be): …`, `fix(be): …`, `test(be): …`, `docs(be): …`. Don't push, merge, rebase or reset unless the
   person you work for asks.
5. Docs and code comments in English; answer the team in Vietnamese when they write in Vietnamese.

## Setup and commands

Python 3.10–3.12 (not 3.13: `rapidocr_onnxruntime` has no build), Poppler and Tesseract (eng) on PATH,
FFmpeg for audio only.

```bash
python -m pip install -r requirements-dev.txt
python -m pytest -q                                   # 21 tests on the sample book, ~10 s
python -m ielts_importer run <book.pdf> [--tests 1,2] [--skills reading,listening]
python -m ielts_importer check <test.json>            # rule checks after a manual edit
python -m ielts_importer coverage <test.json>         # vs the PDF text layer (born-digital books)
python -m ielts_importer serve --open                 # review app, http://127.0.0.1:8765
```

Repo root (TypeScript side): `npm run content:import` (env `IMPORT_FILE`, see `src/test/import/content-import.run.ts`);
integration test `src/test/integration/content-import.int.test.ts` needs the local Postgres from `dev-setup`.

## Code map

| Module | Role |
|---|---|
| `plan.py` | classify every page (test start, Listening part, Reading passage, keys, scripts, Writing/Speaking, GT, back matter), match recordings → `<book>.plan.json` |
| `pdf.py`, `ocr.py`, `images.py` | Poppler wrappers, Tesseract, image clean-up |
| `layout.py` | lines with word boxes from the text layer, RapidOCR or Tesseract; `merge_rows` = reading order incl. two-column pages |
| `ielts_parse.py` | passages, question groups, types (`detect_type`), rules, options, gaps → `{{gap:N}}`, notes as Markdown blocks, picture groups |
| `keys.py` | answer-key pages: column anchors, IN EITHER ORDER pairs, variants (`text_variants`) |
| `extract.py` | one test end to end: two-reader key comparison, picture crops, rule checks, `recheck` |
| `batch.py`, `cli.py` | commands |
| `audio.py`, `export.py`, `ai_check.py`, `web/` | audio cut proposal, export with R2 keys, optional Ollama check, review app |

## How to check a change

- `pytest` passes.
- On real books (locally, numbers only): `run` Cambridge 17 (born-digital) → 8 tests with 37–40 rows, a key for
  every row, at most 1 blocking flag each; `coverage` on each Reading test → missing words only header fragments,
  4-gram order ≥ 97 % on passage pages. For page-map changes, re-plan all 15 books and diff against the previous
  `plan.json` (pattern in `docs/HANDOFF.md`). Any change in Cambridge 17 output must be intended.

## Lessons already learned (don't re-learn them)

- Born-digital: text layer first, RapidOCR second reader. Scans: RapidOCR first, Tesseract second. Any key
  disagreement blocks export; a key read by one reader only is a review flag.
- Two-column passages: never merge rows across the gutter (`column_split` / `_side` in `layout.py`).
- `pdftotext` without `-layout` removes line-end hyphens; use `-layout` when the printed line ends matter.
- OCR drops spaces ("Label themapbelow"): `detect_type` also matches the squashed text.
- The student page's Markdown: blocks split by blank lines; a block whose lines all start with `- ` is a list;
  `###` heading; `**A** …` paragraph label; GFM tables work; `{{gap:N}}` is shown as text (FE's job).
- Diagram / map / flow-chart groups: the picture is cut out to `images/q<a>-<b>.png` and questions point at it.
- Remote imports send hundreds of statements per test (minutes each over the pooler): the runner timeout is
  30 min; the SQL-Editor files are faster (`docs/remote-import-runbook.md`).
