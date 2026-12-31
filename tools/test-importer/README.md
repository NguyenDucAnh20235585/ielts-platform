# IELTS test importer (local)

Turns a practice-book PDF (born-digital or scanned) and its Listening recordings into a **draft test**
for the platform. Everything runs on the user's computer: no cloud service, no API key.

The machine does the first pass; a person checks every test in a local review app before anything
reaches the database. The teacher's guide (Vietnamese) is `docs/backend/ocr-importer-guide.vi.md` in
the team docs folder; design and decisions: `docs/backend/prompts/ocr-test-importer.md`, D-019.

> **Copyright.** Books, recordings, page images, OCR text and the extracted `test.json` files are never
> committed. They live in the output folder outside the repo (default `../../../ocr-output`, i.e.
> `D:\IELTS_Web_Reading_Listening\ocr-output`). Tests in this folder use an original sample book
> (`tests/fixtures/sample_book.py`). See OI-26.

## Pipeline

| Step | What it does | Code |
|---|---|---|
| 1. Plan | Classifies every page (test, Listening part, Reading passage, answer keys, scripts, Writing/Speaking, General Training) and matches each test with its recording. Born-digital pages use the text layer; scans use Tesseract at 150 dpi. | `plan.py` |
| 2. Read | Lines with positions: the PDF text layer (born-digital) or RapidOCR at 300 dpi (scans). | `layout.py` |
| 3. Parse | Question groups, types, rules ("ONE WORD AND/OR A NUMBER"), shared options, gaps → `{{gap:N}}`, passages with paragraph labels. | `ielts_parse.py` |
| 4. Keys | The key page is read by **two readers** (text layer + RapidOCR, or RapidOCR + Tesseract). Disagreements become blocking flags. | `keys.py`, `extract.py` |
| 5. Check | 1–40 present once, 4 parts / 3 passages, key among the options, key within the word limit, gap tokens present. | `extract.check` |
| 6. Audio | Proposes the 3 cut points (each part ends with a long pause followed by the next part's announcement and reading pause), then cuts losslessly after the teacher confirms. | `audio.py` |
| 7. Review | Local web app: page image beside editable fields, flags, picture crops, audio cuts, export. | `web/` |
| 8. AI (optional) | A small local model (Ollama) suggests OCR/key problems as review flags. Never edits. | `ai_check.py` |
| 9. Import | `npm run content:import` in the repo creates a DRAFT through the admin services, in one transaction. | `src/backend/content-import/` |

## Run it

### Teacher (Docker Desktop, installed once by a developer)

Double-click `start.bat` → the app opens at <http://127.0.0.1:8765/>. `stop.bat` stops it. The first
start builds the image (a few minutes). Files are kept in the output folder.

### Developer (no Docker)

Needs Python 3.10–3.12 (`rapidocr_onnxruntime` has no 3.13 build yet), and on `PATH`: Poppler (`pdftoppm`, `pdftotext`, `pdfinfo`), Tesseract 5 with the
English model, FFmpeg (`ffmpeg`, `ffprobe`).

```powershell
cd tools\test-importer
python -m pip install -r requirements-dev.txt
python -m pytest -q                          # 21 tests on the original sample book
python -m ielts_importer serve --open        # the review app (run-local.bat does this)
```

Command line, for batch work:

```powershell
python -m ielts_importer run "D:\...\Cambridge IELTS 17.pdf"            # page map + every test in one go
python -m ielts_importer check ..\..\..\ocr-output\c17\t1-reading\test.json   # rule checks after an edit
python -m ielts_importer coverage ..\..\..\ocr-output\c17\t2-reading\test.json  # vs the PDF text layer
python -m ielts_importer plan "D:\...\Cambridge IELTS 17.pdf"           # → ocr-output/c17/c17.plan.json
python -m ielts_importer extract ..\..\..\ocr-output\c17\c17.plan.json --test 1 --skill reading
python -m ielts_importer audio "D:\...\elt-ielts17-t1.mp3"              # proposed cut points
python -m ielts_importer cut-audio c17 --test 1                          # cut (confident proposals only)
python -m ielts_importer export c17 --test 1 --skill listening           # → _ready/, with R2 object keys
```

`export` fills `audio_object_key` / `image_object_key` with `media/<book>/test-<n>/<file>` and writes
`upload-list.csv`; upload those files to R2 under those keys (D-009).

Settings (all optional) go in `.env`, see `.env.example`.

### Import into the local database (developer)

```powershell
# in the repo root; local Supabase running (dev-setup.md)
$env:IMPORT_FILE="D:\IELTS_Web_Reading_Listening\ocr-output\_ready\c17-t1-reading\test.json"
npm run content:import                       # dry run: checks everything, rolls back
$env:IMPORT_DRY_RUN="0"; npm run content:import
```

`IMPORT_FILE` may also be a folder (every `<sub>/test.json`, e.g. the whole `_ready` folder) or paths
separated by `;`. `IMPORT_DATABASE_URL` overrides `DATABASE_URL` for one run. The command refuses a
non-local database unless `IMPORT_ALLOW_REMOTE=1` (only with the lead's approval), refuses a title that
already exists unless `IMPORT_ALLOW_DUPLICATE=1`, and refuses unresolved blocking flags unless
`IMPORT_FORCE=1`. Media files are uploaded to R2 by hand (OI-29).

Diagram, map and flow-chart questions: the picture is cut out of the page automatically into
`<test>/images/q<a>-<b>.png` (review flag `figure_cropped`), and question texts point at it where the label
text is unusable. Handoff notes for the next owner: `CLAUDE.md`, `docs/HANDOFF.md`.

## Output folder

```
ocr-output/
  _inbox/<book>/            PDF + recordings uploaded through the app
  <book>/<book>.plan.json   page map (editable in the app)
  <book>/cache/             OCR caches (safe to delete)
  <book>/view/              page images for the app (safe to delete)
  <book>/t<n>-<skill>/      test.json (edited), test.ocr.json (machine version), audio/, images/
  _ready/<book>-t<n>-<skill>/  exported: test.json + part1..4 audio + pictures
```

Paths inside the output folder are stored relative to it, so the same folder works on Windows and in Docker.

## `test.json`

`test` (title, type), `sections[]` (title, instruction, content, audio_file) → `groups[]` (instruction,
content with `{{gap:N}}`, options, rules, image_file) → `questions[]` (number, type, answer_format,
content, options, config, answer_key, provenance {page, bbox}), `flags[]` (severity block/review/info,
kind, where, detail, resolved), `audio` (cuts, confirmed, parts), `metrics`. The importer validates it
with Zod (`src/backend/content-import/import-test.ts`) and then every admin-API rule applies.
