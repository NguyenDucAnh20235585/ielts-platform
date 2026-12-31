# Runbook — import Cambridge 17 into Supabase Remote (test deploy)

**Status:** prepared 2026-12-25, **not run**. Needs the lead's approval first (his rule: no data change on
Supabase Remote without talking to him). Branch `feat/be-ocr-importer` (not committed yet).

## What is ready

- 8 drafts: Cambridge 17, Tests 1–4, Reading + Listening, in `D:\IELTS_Web_Reading_Listening\ocr-output\_ready\`
  (outside the repo; copyrighted content, internal use only — OI-26).
- Reviewed by hand: every flag closed after checking against the book's text layer (born-digital PDF).
  Fixes are scripted and repeatable: `ocr-output\c17\review_fixes.py`. Quality scan: `ocr-output\c17\quality.py`
  (every word of every source page is present; passages in the book's reading order).
- Checked on local Postgres: all 8 import through the admin services with **0 publish errors**; after
  publishing, a student attempt with the answer keys scores **40/40 (band 9)** on each.
- Audio: each recording cut into 4 parts (all cuts "confident", not yet checked by ear). Object keys are
  already in the drafts: `media/c17/test-<n>/listening-part-<m>.mp3` (16 files, 270 MB). Upload tree:
  `ocr-output\_r2-upload\media\…` + `upload-list.csv`.

## Before running

1. Lead approves the import (and the content: real Cambridge material on the hosted site, OI-26 — keep the
   deploy private or the tests hidden).
2. Remote schema = the repo's migrations on `main` (Cong/lead). The dry run fails cleanly if not.
3. An ADMIN account exists on Remote; note its email.
4. Lê Hiếu uploads the folder `ocr-output\_r2-upload\media` to the bucket root, so the keys match, and the
   deployed app has `R2_PUBLIC_BASE_URL` (OI-11). Until then Listening shows no audio; Reading works.

## Option A (recommended): SQL Editor, no connection string needed

`D:\IELTS_Web_Reading_Listening\ocr-output\_sql\` holds one file per test (55–76 KB), generated from the
reviewed test.json through the admin services on a local database. For each file: Supabase dashboard →
**SQL Editor** → New query → paste the whole file → **Run**. "Success. No rows returned" means done.

- One transaction per file: an error leaves nothing behind.
- It refuses to run without an ADMIN account, and refuses a second run ("Already imported: …").
- The drafts are authored by the first admin account; the IDs are new UUIDs.
- Checked on a fresh local database exactly this way: draft, 0 publish errors, a perfect attempt scores 40/40,
  second run refused.
- A schema difference on Remote (missing migration) shows up as an error and nothing is written.

## Option B: from a terminal (slow over the network: minutes per test)

The import sends several hundred statements per test, each a few round trips to the Singapore pooler, so it
can take minutes per test. The timeout is 30 minutes so a real import is never cut short.

## Run (Windows PowerShell, repo root)

```powershell
cd D:\IELTS_Web_Reading_Listening\ielts-platform
git switch feat/be-ocr-importer; npm.cmd ci
# Supabase dashboard → Connect → Session pooler (works on IPv4; the direct connection is IPv6 only).
# Paste it at the prompt (not typed into the command, so it stays out of the PowerShell history).
# Percent-encode reserved characters in the password (@ → %40, # → %23 …). SSL is turned on by the script.
$env:IMPORT_DATABASE_URL = Read-Host "Remote connection string"
$env:IMPORT_ALLOW_REMOTE = "1"
$env:IMPORT_ADMIN_EMAIL  = "<admin email on Remote>"
$env:IMPORT_FILE         = "D:\IELTS_Web_Reading_Listening\ocr-output\_ready"

npm.cmd run content:import          # 1) dry run: everything is checked, then rolled back
```

Expected: `Target database: <host> (REMOTE) · 8 file(s) · dry run`, `Tests 8 passed`, every test
`Publish validation: 0 error(s)`; the only warnings are `AUDIO_NOT_VERIFIED` (files are not looked up in R2).

```powershell
$env:IMPORT_DRY_RUN = "0"; npm.cmd run content:import    # 2) real import: 8 DRAFT tests
Remove-Item Env:IMPORT_DATABASE_URL, Env:IMPORT_ALLOW_REMOTE, Env:IMPORT_DRY_RUN   # 3) clean up
```

Each test is one transaction: a failure leaves nothing behind. Running it again is refused (same titles).

## Audio upload (R2)

- Script: `ocr-output\_r2-upload\upload-to-r2.ps1` (Wrangler, one call per file, keys = folder paths,
  `audio/mpeg`). Run `npx.cmd wrangler login` once, then
  `powershell -ExecutionPolicy Bypass -File .\upload-to-r2.ps1 -Bucket <bucket-name>` in that folder.
- Bucket → Settings → Public Development URL → Enable (r2.dev: rate-limited, fine for a test deploy; a custom
  domain for production). Open `<public URL>/media/c17/test-1/listening-part-1.mp3` to check.
- Set `R2_PUBLIC_BASE_URL=<public URL>` (no trailing slash) in the deployment's environment and redeploy.
  The player uses a plain `<audio src>`, so no CORS rule is needed.

## After

- Admin page: review each draft, then publish (by the lead/teacher, not by the script).
- Open one Listening test and play each part; if a part starts in the wrong place, re-cut it in the
  importer app and re-upload that file under the same key.
- To undo: delete the drafts in the admin page (they are not published).
