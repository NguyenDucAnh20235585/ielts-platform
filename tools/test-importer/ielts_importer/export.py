"""Final export of a reviewed test: test.json + media files + the list of files to upload to R2.

Media are uploaded to R2 by hand (D-009), so the export fills `audio_object_key` / `image_object_key`
with predictable keys and writes `upload-list.csv` (local file → object key). Once the files are in
the bucket under those keys, the imported test plays its audio without further edits.
"""

from __future__ import annotations

import csv
import json
import os
import shutil
from pathlib import Path

from .config import resolve_path

SKILLS = ("reading", "listening")


class ExportRefused(Exception):
    """The test is not ready (open blocking flags, unconfirmed audio cuts, missing files)."""


def media_key(book: str, test_no: int, name: str) -> str:
    # e.g. media/c17/test-1/listening-part-1.mp3 — matches objectKeySchema (letters, digits, . _ - /)
    return f"media/{book}/test-{test_no}/{name}"


def export_test(output_root: Path, book: str, test_no: int, skill: str) -> Path:
    source = output_root / book / f"t{test_no}-{skill}" / "test.json"
    if not source.is_file():
        raise ExportRefused(f"{source.name} not found; scan the test first")
    doc = json.loads(source.read_text(encoding="utf-8"))
    open_blocks = [f for f in doc.get("flags", []) if f["severity"] == "block" and not f.get("resolved")]
    if open_blocks:
        raise ExportRefused(f"Còn {len(open_blocks)} lỗi chặn chưa xử lý")
    if skill == "listening" and doc.get("audio") and not doc["audio"].get("confirmed"):
        raise ExportRefused("Hãy xác nhận chỗ cắt audio trước")

    target = output_root / "_ready" / f"{book}-t{test_no}-{skill}"
    target.mkdir(parents=True, exist_ok=True)
    uploads: list[tuple[str, str]] = []
    for s, section in enumerate(doc["sections"], 1):
        if section.get("audio_file"):
            src = resolve_path(section["audio_file"], output_root)
            name = f"{skill}-part-{s}{src.suffix.lower()}"
            shutil.copyfile(src, target / name)
            section["audio_file"] = name
            section["audio_object_key"] = media_key(book, test_no, name)
            uploads.append((name, section["audio_object_key"]))
        for g, group in enumerate(section["groups"], 1):
            if group.get("image_file"):
                src = resolve_path(group["image_file"], output_root)
                name = f"{skill}-s{s}-g{g}{src.suffix.lower()}"
                shutil.copyfile(src, target / name)
                group["image_file"] = name
                group["image_object_key"] = media_key(book, test_no, name)
                uploads.append((name, group["image_object_key"]))
    tmp = target / f"test.json.{os.getpid()}.tmp"
    tmp.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, target / "test.json")
    with (target / "upload-list.csv").open("w", newline="", encoding="utf-8") as out:
        writer = csv.writer(out)
        writer.writerow(["local_file", "r2_object_key"])
        writer.writerows(uploads)
    return target
