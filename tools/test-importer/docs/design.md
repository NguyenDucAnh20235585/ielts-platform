# Prompt — build the local IELTS PDF → web test importer (v2, all local)

> How to use: open a Claude session linked to `D:\IELTS_Web_Reading_Listening` and paste everything below the line.
> v2 (2026-12-25) replaces v1. Everything runs on the user's machine and is free: no cloud AI, no API key.
> The teacher runs it herself in a browser; a developer installs it once.

---

You are a senior backend engineer on our team's IELTS Reading & Listening web app. Build a **local, free** tool that turns scanned or PDF IELTS practice books into **draft tests on our platform**, with the **lowest error rate we can reach locally** and a **review page** where a person checks and fixes everything before it goes live.

Work in phases (§9). Stop at each checkpoint, report to me (Khiêm), and wait for my OK. Explain to me in Vietnamese. Write code, comments and files under `docs/` in English. Write the teacher's guide and the app's UI text in Vietnamese.

## 1. Context

- **Repo:** `D:\IELTS_Web_Reading_Listening\ielts-platform`. Next.js 16 monolith with TypeScript strict, Zod 4, postgres.js, Supabase Postgres + Auth, and Vitest.
- **Layout on `main`:**
  - `src/backend` — server code. Admin services are in `src/backend/services/admin-*.ts`; request schemas in `src/backend/admin/request-schemas.ts`.
  - `src/shared` — validators such as `publish-validation.ts`, `answer-key-validation.ts`, `question-rules.ts`.
  - `src/frontend` — FE code (not ours).
- **Work branch:** `feat/be-ocr-importer`, branched from `origin/main` @ `e8b7385`, upstream unset.
  - It already holds `tools/test-importer/` with `plan` (page classification), PDF rendering, the Tesseract second reader, and watermark cleaning.
  - None of it is committed yet.
- **Sample books:** `D:\IELTS_Web_Reading_Listening\ielts_cambrigde_practice_test\` (spelling as on disk); see §5.
- **Docling source** (the lead's suggestion): `D:\IELTS_Web_Reading_Listening\docling-main\` (docling 2.159.2).
- **Outputs:** `D:\IELTS_Web_Reading_Listening\ocr-output\`, outside the repo.

## 2. Read first

1. `docs/backend/INSTRUCTIONS.md` (scope, Git rules, style).
2. `docs/backend/api-contract.md`:
   - §2.2 types and `answer_format`;
   - §2.3 Markdown, `{{gap:N}}`, `{{gap}}`, paragraph labels `**A**`;
   - §2.4–2.5 answers and keys;
   - §6–7 admin API;
   - §12.6 publish validation.
3. `docs/backend/decisions.md`: D-009, D-012, D-014, D-015, D-016 … D-018.
4. `docs/backend/open-issues.md`: OI-10, OI-11, OI-26.
5. `docs/Lead_Messages.txt`.
6. The repo files named in §1.
7. `supabase/seed.sql` — how the seed writes groups and questions; for example, a note-completion question's `content` is its line with `______` in place of the gap.

## 3. Hard rules

- **Local only.**
  - No cloud AI or OCR service. Nothing leaves the machine.
  - Models are downloaded once (Docling from Hugging Face at Docker build time; Ollama models from the Ollama registry). After that, everything runs offline.
- **Git** (lead's rules):
  - One logical change per commit.
  - Never mix code synced from other branches with this feature in one commit.
  - Do not push, merge, rebase or rewrite history. Commit only when I say so.
- **Database:**
  - No migration, schema or seed change.
  - Imports create **DRAFT** versions only, in the **local** database by default.
  - Supabase Remote only after the lead approves the production path (§8.7).
- **Copyright** (OI-26): the sample books are Cambridge material.
  - Never commit PDFs, audio, page images, OCR text or extracted JSON from them.
  - Repo tests and fixtures use **original** content only (§10).
  - Committed reports contain metrics only.
- **Libraries:** list every new dependency (Python packages, Docker images, Ollama models) with version, licence, size and reason, and get my OK before adding it (D-014).
  - Prefer permissive licences.
  - Avoid AGPL: use poppler or `pypdfium2`, not PyMuPDF.
- **Scope:** do not change existing API behaviour, services or FE code. The production import endpoint (§8.7) is a separate, later PR that needs the lead and FE.

## 4. Users and goals

- **The teacher** runs everything:
  1. double-clicks a desktop shortcut;
  2. a local web app opens in her browser;
  3. she uploads the PDF and audio;
  4. she confirms which pages are which;
  5. she scans a test;
  6. she reviews and fixes it side by side with the page images;
  7. she sends it to the website as a DRAFT.
- **A developer** installs Docker Desktop and the tool once (guide in `tools/test-importer/README.md`).
- **Machines differ.** The tool must work on a modest laptop (CPU only, 8 GB RAM) with OCR and rule checks. The optional local AI (§6.5) turns on only where the machine can run it.
- **Quality bar:**
  - answer keys correct after review, and any disagreement between the two key readers **blocks** sending;
  - every uncertain spot flagged with its reason;
  - review time measured, with a target of under 30–60 minutes per test.

## 5. Facts about the input (checked 2026-12-25)

- **Books:** 15 books (Cambridge 7–21). Each has 4 tests (Listening + Reading each), Writing and Speaking (ignore), audioscripts (ignore) and answer keys at the back. About 120 web tests in total.
  - Test numbering differs: book 12 uses tests 5–8.
  - Older books say "SECTION 1"; newer ones "PART 1".
  - Running headers alternate between "Test N" and the skill name.
  - Some text layers have letter-spaced headings ("R E A D ING").
  - Some books include General Training tests and keys; ignore them.
- **PDFs:**
  - Born-digital with a real text layer: 11, 17 (use it as ground truth for text).
  - Scan with an OCR text layer: 13, 21.
  - Image scans: the rest. They range from 96 to 600 ppi; book 8 is 1-bit with speckles.
  - Book 12 has coloured watermarks: a site URL banner at the top and bottom of every page and a logo in the middle.
- **Audio:**
  - One file per test with all 4 Listening parts, to be split into 4 (one per section).
  - Names are inconsistent; book 15 tests 3–4 are `.m4a`.
- **Measured** (Tesseract 5, 300 dpi, book 17, text layer as reference):

  | Page type | Character error rate |
  |---|---|
  | Passage page | 0.03% |
  | Questions page with a summary box | 12% |
  | Listening notes page with gaps | 27% |

  Dotted answer lines and the gap numbers next to them are what break. Prose is fine; structure is the hard part.
- **Answer keys:**
  - `/` alternatives; optional words in brackets;
  - "IN EITHER ORDER" pairs, which mean one choose-TWO question;
  - letters for matching; words for TFNG / YNNG;
  - explanations live online, not in the PDF, so `explanation` stays null.
- **Current `plan` results:**
  - Book 17: all 4 tests, all parts, passages and key pages correct.
  - Book 8: correct, after adding key assignment by order (its key pages have no readable "TEST n").
  - Book 12: watermark lines are now filtered. Heading detection was being changed to work line by line (the last edit may be partly applied — check it).

## 6. Design

```
upload ─► plan (page map) ─► first pass: text layer | Docling (layout + OCR + tables)
                                    │                 └─ second reader: Tesseract on a cleaned image
                                    ▼
                         IELTS parser (rules) ─► test.json + flags
                                    │
                    checks (rules + repo validators via dry-run)
                                    │
                    optional local AI review (Ollama) ─► suggestions as flags
                                    ▼
                  review page (teacher edits) ─► import DRAFT ─► admin preview ─► publish
```

1. **Page map (`plan`):** the existing classifier (§5), shown to the teacher as a table with page thumbnails she can correct.
2. **First pass:**
   - Born-digital pages: text layer (with layout positions from `pdftotext -bbox-layout`).
   - Otherwise: **Docling's standard pipeline** on CPU — layout model, OCR engine, table structure. Use its block types, reading order and bounding boxes.
   - Phase 0 compares Docling's OCR engines (EasyOCR, RapidOCR, Tesseract) and keeps the best on our pages.
3. **Second reader:** Tesseract on a cleaned image (colour watermark removal, despeckle). Each block is aligned with it (rapidfuzz), and a disagreement becomes a `review` flag with both readings and the image crop.
4. **IELTS parser** (deterministic, unit-tested). It turns blocks into the structure of §7:
   - section and passage headings;
   - "Questions a–b" group headers and their instructions (keeping bold words such as **ONE WORD ONLY** as Markdown);
   - question type from the instruction ("Choose TWO letters" → `MCQ_MULTI`, TRUE/FALSE/NOT GIVEN, matching headings / information / features / endings, note / table / form / flow-chart / summary / sentence completion, short answer, map / plan / diagram labelling);
   - `max_words` / `allow_number` from the instruction wording;
   - dotted lines next to a number → `{{gap:N}}` in the group content, and the question content as its line with `______`;
   - option lists A–Z and i–x;
   - paragraph labels `**A**` when matching questions refer to them;
   - tables → GFM tables with gap tokens;
   - pictures (maps, plans, diagrams) → crop PNG + `image_file`.

   Anything the parser cannot place becomes a flag. It never guesses silently.
5. **Answer keys, read twice:**
   - First pass and Tesseract each go through the same deterministic key parser.
   - Normalise: `/` alternatives; bracketed optional words → variants with and without them; number words; IN EITHER ORDER; TFNG wording → `NOT_GIVEN`.
   - The two readings must agree; otherwise the flag is `block`.
6. **Checks:**
   - Numbers run 1…40 with no gaps.
   - Listening has 4 parts × 10 questions; Reading has 3 passages.
   - Every question has a key, and choice keys exist in the options.
   - TEXT keys meet the word limit.
   - Gap tokens match question numbers.
   - The type is consistent with the instruction.
   - Plus the repo's validators through `npm run content:import -- --dry-run`.
7. **Optional local AI** (Ollama, free):
   - The tool detects whether Ollama runs and what the machine can carry (RAM, GPU). It picks a model tier from a small config (e.g. very small for 8 GB, 3–8B for 16 GB+, a small vision model with a GPU) and skips cleanly when nothing fits.
   - Text model: it receives one group at a time (extracted JSON + both OCR readings) and returns structured suggestions:
     - suspected OCR typos with a proposed fix;
     - type vs instruction mismatches;
     - missing options;
     - key format problems.
   - Vision model (GPU only): looks at the crop where the two OCR readers disagree and says which reading matches the image.
   - **Suggestions never change the data.** They appear as flags the teacher accepts or ignores.
   - Phase 4 picks the actual models by measuring them on the golden set; confirm current model names and licences at that time.
8. **Review web app** (local, FastAPI + plain HTML/JS, no build step), with Vietnamese UI:
   - screens: upload → page map → scan progress → review → Listening audio cuts → send;
   - review: page image on the left, editable fields on the right, flags highlighted with reasons, keys table, "Kiểm tra lại" (re-run checks), "Lưu" (save `test.json`);
   - "Đưa lên web": local DB import for now;
   - production path (later PR, needs the lead and FE): an admin endpoint `POST /api/admin/tests/import` that validates `test.json` and creates the DRAFT with the same services, plus an upload button in the admin UI, so the teacher's machine never holds database credentials.
9. **Audio:** ffmpeg `silencedetect` proposes 3 cut points; the teacher listens and adjusts in the app; the tool writes 4 parts (converting `.m4a`). Uploading media to R2 stays manual (D-009); the app lists the files and object keys (OI-11 style, e.g. `tests/c17-t1-listening/v1/section-1.mp3`).
10. **Import:**
    - `npm run content:import`, run by a Vitest config the same way as `demo:flow`.
    - It validates `test.json` with Zod and calls the admin services inside **one** outer transaction (a facade whose `begin` maps to a savepoint), so a failure leaves nothing behind.
    - `--dry-run` rolls back.

## 7. `test.json` (canonical format, mirrors the admin request bodies 1:1)

```jsonc
{
  "source": { "book": "c17", "pdf": "…", "test_no": 1, "skill": "reading", "pages": [16, 27], "key_pages": [120], "tool_version": "…" },
  "test": { "title": "Cambridge 17 — Test 1 — Reading", "type": "READING", "description": null, "settings": null },
  "sections": [
    {
      "title": "Reading Passage 1", "instruction": "…", "content": "Markdown passage with **A** … labels",
      "audio_object_key": null, "audio_file": null, "provenance": { "pages": [16, 17] },
      "groups": [
        {
          "instruction": "**Questions 1–6**\n\nComplete the notes below.\n\nChoose **ONE WORD ONLY** from the passage for each answer.",
          "content": "Markdown with {{gap:1}} …", "options": null,
          "rules": { "max_words": 1, "allow_number": false },
          "image_object_key": null, "image_file": null,
          "questions": [
            { "number": 1, "type": "NOTE_COMPLETION", "answer_format": "TEXT", "content": "… ______ …",
              "options": null, "config": null,
              "answer_key": { "correct_answer": { "accepted": ["…"] }, "grading_config": null, "explanation": null },
              "provenance": { "page": 18, "bbox": [0.1, 0.2, 0.9, 0.25] } }
          ]
        }
      ]
    }
  ],
  "flags": [ { "id": "F1", "severity": "block|review|info", "where": "q7.content", "kind": "ocr_disagree|unplaced|rule|key_mismatch|ai_suggestion", "detail": "…", "suggestion": null, "page": 19, "bbox": [] } ],
  "metrics": { "pages": 12, "seconds": 0, "flags": {} }
}
```

- One question row per `MCQ_MULTI`, with `config.select_count`.
- TFNG / YNNG options are filled in by the server.
- `provenance`, `flags` and `metrics` are not sent to the API.

## 8. Teacher workflow (what the guide shows)

1. Double-click **IELTS Import**. Docker starts and the browser opens `http://localhost:8765`.
2. Drag in the PDF and audio files. The page map appears; fix any row if needed.
3. Click **Quét** on a test. A progress bar runs, then the review page opens.
4. Fix the flagged items; click **Kiểm tra lại** until no `block` flags remain; click **Lưu**.
5. For Listening, confirm the 4 audio cuts.
6. Click **Đưa lên web**. The DRAFT appears in admin; preview it, then publish.

## 9. Phases and checkpoints

- **Phase 0 — measure (checkpoint):**
  - Finish and harden `plan` for all 15 books (make it faster: OCR only heading bands where possible).
  - Build the golden set outside Git (`ocr-golden\`): book 17 Test 1 Reading + Listening (text layer as truth), one book 11 test, and one hard scan (book 8 or 12), structure hand-checked by me.
  - Compare first-pass options on it: text layer, Docling with each OCR engine, Tesseract alone. Metrics: character error rate per block, parser structure exactness, key accuracy, seconds per page on CPU.
  - Report in `docs/backend/reports/ocr-benchmark.md` (metrics only).
- **Phase 1 — Reading end-to-end (checkpoint):** first pass → parser → keys → checks → `test.json` with flags → dry-run → local DRAFT import → admin preview.
- **Phase 2 — teacher app (checkpoint):** upload, page map, scan with progress, review/edit/save, send (local import).
- **Phase 3 — Listening:** audio cuts in the app, picture crops, form / table / flow-chart / map questions, multi-letter questions.
- **Phase 4 — local AI (checkpoint):** Ollama integration, hardware detection and model tiers, suggestion flags; measure what it catches on the golden set and how long it takes on CPU.
- **Phase 5 — packaging:**
  - Dockerfile + Compose (tool; Ollama as an optional service);
  - Windows launcher (`.bat` + desktop shortcut that starts Docker and opens the browser);
  - `README.md` for the developer;
  - `docs/backend/ocr-importer-guide.vi.md` for the teacher, with screenshots made from synthetic content;
  - decision record D-019;
  - `dev-setup.md` and `open-issues.md` updates.

## 10. Tests

- Unit tests:
  - pytest: page classifier, IELTS parser rules, key parser and normaliser, aligner, checks;
  - Vitest: `test.json` schema and mapping.
- **End-to-end on original content:** generate a synthetic PDF from our seed test "Reading Practice 1", plus a scanned-looking variant (noise, slight rotation, a fake coloured watermark). Run plan → scan → checks → dry-run against the local DB. No Cambridge material anywhere in the repo or CI.

## 11. Acceptance

1. Golden set:
   - keys correct, or blocked;
   - every OCR disagreement flagged;
   - structure correct after review.
   - Report the before-review numbers honestly.
2. One Reading and one Listening test imported locally as DRAFT through the teacher app; `validate` passes; admin preview matches the book.
3. A teammate who never saw the tool installs it with the README. Someone non-technical then completes §8 with only the Vietnamese guide.
4. Typecheck, lint on the new paths, and all tests green; existing tests unchanged.

## 12. Working style

- Before each phase, list the files you will create or change.
- Ask before anything destructive.
- When unsure about a book's layout or a question type, stop and ask instead of guessing.
- Keep each long step resumable (cache renders and OCR on disk); a crashed run must not leave half-written files.
