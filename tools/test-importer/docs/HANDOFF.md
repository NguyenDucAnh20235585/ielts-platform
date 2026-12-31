# OCR importer — handoff (2026-12-31)

From Khiêm (backend) to the next owner of the OCR work. Claude: read `../CLAUDE.md` first.

## Where things stand

| Area | State |
|---|---|
| Page maps | All 15 books planned (7–21): 56/60 tests complete (book 20's PDF has no answer-key pages). Books 7, 8, 11, 12, 13, 17, 21 checked page by page. |
| Born-digital book (17) | 8/8 tests extracted with full structure; reviewed by hand; local DB: 0 publish errors, a perfect attempt scores 40/40 on each. |
| Scanned books | Structure is good; answer-key pages cause most flags (book 8 Test 1 Reading: 6 blocking, 12 review). Only book 17 has been reviewed. |
| Pictures | Diagram / map / flow-chart pictures are cut out automatically (checked on book 8 T1 R, book 16 T1 L map, book 16 T2 L flow-chart). |
| Audio | Cut proposal found 3 "confident" cuts on 5/5 recordings tried; never checked by ear. |
| Review app | Works (Playwright-tested on the sample book). Docker image never built (no Docker where it was written): test `start.bat` on Windows. |
| Import | `npm run content:import` (draft only, one transaction, dry run by default, local unless `IMPORT_ALLOW_REMOTE=1`); 4 integration tests. |
| Supabase Remote | Cambridge 17's 8 drafts prepared; a dry run against Remote passed (0 publish errors). Whether the real import (SQL Editor) and the R2 audio upload were done: **ask Khiêm**. The lead's approval was pending. |

Details and numbers: `benchmark.md`. Full spec: `design.md`. Teacher guide (Vietnamese): `teacher-guide.vi.md`.

## Not in git — get these from Khiêm privately (never commit them)

| What | Where on Khiêm's machine |
|---|---|
| Book PDFs and recordings | `D:\IELTS_Web_Reading_Listening\ielts_cambrigde_practice_test\` |
| Output folder: plans for 15 books, caches, Cambridge 17 results | `D:\IELTS_Web_Reading_Listening\ocr-output\` |
| Cambridge 17 manual review, repeatable | `ocr-output\c17\review_fixes.py` (run after `extract`), `ocr-output\c17\quality.py` (coverage scan) |
| Exported drafts, SQL files, audio for R2 | `ocr-output\_ready\`, `ocr-output\_sql\`, `ocr-output\_r2-upload\` (+ `upload-to-r2.ps1`) |
| Reviewed JSON, zipped | `ocr-output\c17-reviewed-json.zip` |

Keep the same layout (`<workspace>\ielts-platform`, `<workspace>\ocr-output`) and the default paths work; otherwise
set `IMPORTER_OUTPUT`. Paths inside `ocr-output` are stored relative to it, so the folder can be copied as is.
(`D:\…\ocr-core` was a standalone test copy; it is merged here and no longer needed.)

## Waiting for the lead

- D-019: the importer design and its Python libraries (D-014).
- OI-29: how reviewed tests reach Supabase Remote (CLI with `IMPORT_ALLOW_REMOTE`, SQL Editor files, or a new
  admin upload route) and uploading audio/pictures to R2.
- OI-26: whether Cambridge content may sit on the hosted site at all (keep it internal until then).

## Suggested next steps (most value first)

1. **Answer keys on scans:** most blocking flags. Try 400 dpi or per-column crops for key pages, a third reader
   (Tesseract with another page-segmentation mode) and a majority vote.
2. **Tables:** turn TABLE_COMPLETION groups into GFM tables automatically (columns from word x positions);
   today they come out as rows of text (Cambridge 17 tables were fixed by hand in `review_fixes.py`).
3. **Scanned option lists:** List of Headings and two-column word boxes sometimes lose items.
4. **Review more books** in the review app, starting with the cleanest scans; record each fix as code or a
   scripted fix like `review_fixes.py`.
5. **Windows packaging:** build the Docker image, run `start.bat` end to end, update the teacher guide.
6. **After the lead decides OI-29:** the chosen import route and R2 upload.

## Handy checks

```powershell
python -m pytest -q
python -m ielts_importer run "<books>\cambridge practice test 17\Cambridge IELTS 17.pdf"
python -m ielts_importer coverage <output>\c17\t2-reading\test.json
```

Page-map regression after changing `plan.py` (compare against the previous `plan.json` before overwriting it):

```python
from pathlib import Path; import json
from ielts_importer.plan import classify
from ielts_importer.config import resolve_path, settings
root = settings().output_root
for book in ["c7", "c8", "c17"]:
    old = json.loads((root / book / f"{book}.plan.json").read_text(encoding="utf-8"))
    new = classify(resolve_path(old["pdf"], root), root)
    key = lambda p: [(t["test_no"], t["listening"]["parts"], t["listening"]["key_pages"],
                      t["reading"]["passages"], t["reading"]["key_pages"]) for t in p["tests"]]
    print(book, "same" if key(old) == key(new) else "DIFFERENT")
```

## First message for your Claude

> I'm taking over the OCR importer in `tools/test-importer` (branch `feat/be-ocr-importer`). Read
> `tools/test-importer/CLAUDE.md` and `tools/test-importer/docs/HANDOFF.md`, set up the Python environment,
> run the tests, and tell me in a few lines what works, what is pending with the lead, and what you would do
> first. Don't commit, push or touch Supabase Remote without asking me. Book files are copyrighted: never put
> them or their text in the repo or in chat.
