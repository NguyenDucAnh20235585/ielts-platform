# OCR importer — benchmark (2026-12-25)

Measured on the developer VM (4 CPU cores, 3.9 GB RAM, no GPU) with the books in
`ielts_cambrigde_practice_test/`. **Metrics only**: no book text, page images or answers appear here
(copyright, OI-26). Tool version 0.1.0, branch `feat/be-ocr-importer` (not committed yet).

## 1. Page map (`plan`)

| Books | Result |
|---|---|
| All 15 (7–21): 11 pure scans; 11 and 21 scans with an OCR text layer (treated as scans); 13 mixed; 17 born-digital | 60 tests found. **56/60** complete: Listening parts 1–4 and Reading passages 1–3 on consecutive pages, both key pages and the recording matched. |
| Book 20 | The 4 tests are found, but this PDF has **no answer-key pages** (it ends with the audioscripts), so every key must be typed in the app. |

Books 7, 8, 11, 12, 13, 17 and 21 were checked page by page; the others were checked for consistency
(consecutive pages, parts/passages complete, one key page per skill and test), not page by page.

Classifier fixes found by the 8 new books: "TEST n" garbled by OCR (a Listening "Questions 1–10" page now
opens the next test), Writing sample answers printed inside each test, a broken "answer keys" heading
after the audioscripts, a back cover counted as a key page, and the word "reading" inside a Listening
answer that made a key page count for both skills (which could have attached Listening answers to Reading
questions). Re-running the 15 books after each fix left every earlier result unchanged or corrected it.

The page map is editable in the review app, so a wrong page costs one correction.

## 2. Reading the answer-key pages

Numbers 1–40 found per key page, and agreement with the text layer where the book has one.

| Reader | Book 17 (digital) | Book 8 (scan) | Book 12 (scan) |
|---|---|---|---|
| PDF text layer | 40/40 | — | — |
| RapidOCR, 300 dpi | 36–38/40 | 36–38/40 | 33–34/40 |
| Tesseract, 300 dpi | lower than RapidOCR on every page tried | | |

Decision: first reader = text layer (digital) or RapidOCR (scan); second reader = RapidOCR or Tesseract.
Every disagreement is a blocking flag; a key found by one reader only is a review flag.

Tesseract against the book 17 text layer (character error rate): passage page 0.03 %, question page 12 %,
notes page 27 %. Hence the text layer is always preferred when it exists.

## 3. Whole tests (`extract`)

| Test | Rows | Block | Review | Import dry run (admin services) |
|---|---|---|---|---|
| Book 17, Tests 1–4, Reading | 38–40 | 0–1 | 0–1 | 4/4 pass, 0 publish errors |
| Book 17, Tests 1–4, Listening | 37–39 | 0–1 | 0–3 | 3/4 pass (only "missing audio" warnings: audio upload not built, OI-29); Test 4 has one question type the parser did not recognise (blocking flag, the teacher picks it) |
| Book 8, Test 1, Reading (scan) | 40 | 6 | 13 | — |
| Book 8, Test 1, Listening (scan) | 35 | 1 | 12 | — |

"Rows" is below 40 when one row covers several numbers (e.g. "Choose TWO letters" = one row, 2 marks).
On book 8 most flags are about the key page (roman numerals, letters read twice differently, 2 keys not
found) and two group layouts (an incomplete headings list, a table read as lines). All are shown to the
teacher; none is silently accepted.

Speed: a digital test takes under 1 s from cache; a scanned Listening test took 34 s without cache
(RapidOCR at 300 dpi).

## 4. Audio cuts

Five recordings (book 17 Tests 1, 2, 4; book 8 Test 1; book 12 Test 2): the proposed 3 cut points were
"confident" in all five (exactly three "long pause + announcement + reading pause" patterns). Book 17
Test 1 parts: 414 / 414 / 444 / 456 s. Not checked by ear yet; the app requires the teacher to listen at
each cut and confirm before cutting.

## 5. Docling (lead's suggestion)

Docling 2.159 runs on this VM (CPU, Tesseract OCR engine, layout model ~164 MB, TableFormer). On the scanned
book 8 table page (questions 31–40):

| Method | Gap numbers recovered (of 10) | Time |
|---|---|---|
| Docling TableFormer FAST | 3 (table detected as 2 × 4) | 26.5 s including model load |
| Docling TableFormer ACCURATE, no cell matching | 0 | 12.7 s |
| Our line parser | 10 (as lines, not a table grid) | < 1 s from cache |

Docling also needs PyTorch (CPU wheels ~200 MB plus models) and 13–27 s per page on this machine. It is
therefore **not in the default pipeline**. It stays a candidate for picture/table region detection; the app
currently lets the teacher crop pictures by hand.

## 6. Tests

- `tools/test-importer`: 17 pytest tests on an original sample book (classifier, parser, keys incl. a
  number answer next to its entry number, audio cut choice, recheck, review-app API).
- `src/test/integration/content-import.int.test.ts`: 4 tests against local Postgres (dry run leaves
  nothing, real import creates 4 sections / 38 questions / 38 keys as a draft, one bad question rolls back
  the whole test, unresolved blocking flags are refused).
