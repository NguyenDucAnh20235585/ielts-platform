"""Words and lines with positions, from a born-digital text layer or from Tesseract.

Coordinates are fractions of the page (0–1), so every source and resolution lines up.
The IELTS parser and the answer-key parser only see Line objects, whatever produced them;
Docling plugs in here as a third source.
"""

from __future__ import annotations

import csv
import json
import io
import os
import subprocess
import html
import re
from dataclasses import dataclass, field
from pathlib import Path

from PIL import Image

from . import pdf as pdfmod
from .images import clean_for_ocr


WORD_XML = re.compile(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>', re.S)


@dataclass
class Word:
    text: str
    x0: float
    y0: float
    x1: float
    y1: float
    conf: float = 100.0


@dataclass
class Line:
    page: int
    words: list[Word] = field(default_factory=list)

    @property
    def text(self) -> str:
        return " ".join(w.text for w in self.words)

    @property
    def x0(self) -> float:
        return min(w.x0 for w in self.words)

    @property
    def x1(self) -> float:
        return max(w.x1 for w in self.words)

    @property
    def y0(self) -> float:
        return min(w.y0 for w in self.words)

    @property
    def y1(self) -> float:
        return max(w.y1 for w in self.words)

    @property
    def bbox(self) -> list[float]:
        return [round(self.x0, 4), round(self.y0, 4), round(self.x1, 4), round(self.y1, 4)]


def digital_lines(pdf: Path, page: int) -> list[Line]:
    """Lines from the PDF text layer (pdftotext -bbox-layout), in the layer's reading order."""
    out = subprocess.run(
        ["pdftotext", "-f", str(page), "-l", str(page), "-bbox-layout", "-enc", "UTF-8", str(pdf), "-"],
        capture_output=True, text=True, encoding="utf-8", errors="replace", check=True,
    ).stdout
    # pdftotext does not always escape "&", so read the XHTML with regular expressions, not an XML parser.
    page_match = re.search(r'<page width="([\d.]+)" height="([\d.]+)"', out)
    if not page_match:
        return []
    width, height = float(page_match.group(1)), float(page_match.group(2))
    lines: list[Line] = []
    for line_xml in re.findall(r"<line\b[^>]*>(.*?)</line>", out, re.S):
        words = []
        for x0, y0, x1, y1, text in WORD_XML.findall(line_xml):
            text = html.unescape(text).strip()
            if text:
                words.append(Word(text, float(x0) / width, float(y0) / height, float(x1) / width, float(y1) / height))
        if words:
            lines.append(Line(page, words))
    return lines


def ocr_lines(image: Image.Image, page: int, remove_colour: bool, psm: int = 3) -> list[Line]:
    """Lines from Tesseract (TSV with word boxes) on a cleaned copy of the page."""
    clean = clean_for_ocr(image, remove_colour)
    buffer = io.BytesIO()
    clean.save(buffer, format="PNG")
    result = subprocess.run(
        ["tesseract", "stdin", "stdout", "-l", "eng", "--psm", str(psm), "tsv"],
        input=buffer.getvalue(), capture_output=True, env={**os.environ, "OMP_THREAD_LIMIT": "1"},
    )
    if result.returncode != 0:
        raise RuntimeError(result.stderr.decode(errors="replace")[:300])
    width, height = clean.size
    grouped: dict[tuple[int, int, int], Line] = {}
    reader = csv.DictReader(io.StringIO(result.stdout.decode("utf-8", errors="replace")), delimiter="\t", quoting=csv.QUOTE_NONE)
    for row in reader:
        text = (row.get("text") or "").strip()
        if row.get("level") != "5" or not text:
            continue
        key = (int(row["block_num"]), int(row["par_num"]), int(row["line_num"]))
        left, top, w, h = (int(row[k]) for k in ("left", "top", "width", "height"))
        grouped.setdefault(key, Line(page)).words.append(
            Word(text, left / width, top / height, (left + w) / width, (top + h) / height, float(row.get("conf") or 0))
        )
    return list(grouped.values())


def page_lines(pdf: Path, page: int, kind: str, cache: Path, remove_colour: bool, reader: str = "auto") -> tuple[list[Line], str]:
    """Lines for one page. reader: "auto" (text layer when born-digital, else Tesseract), "text_layer", "tesseract" or "rapidocr"."""
    if reader == "text_layer" or (reader == "auto" and kind == "digital"):
        return digital_lines(pdf, page), "text_layer"
    name = "rapidocr" if reader == "rapidocr" else "tesseract"
    cached = cache / f"lines-{name}-{page:04d}.json"
    if cached.is_file():  # OCR is the slow part: keep it, so an interrupted run resumes where it stopped
        data = json.loads(cached.read_text(encoding="utf-8"))
        return [Line(page, [Word(**w) for w in line]) for line in data], name
    png = pdfmod.render(pdf, page, 300, cache / f"p300-{page:04d}.png")
    with Image.open(png) as image:
        found = rapid_lines(image, page, remove_colour) if name == "rapidocr" else ocr_lines(image, page, remove_colour)
    tmp = cached.with_suffix(".json.tmp")
    tmp.write_text(json.dumps([[w.__dict__ for w in line.words] for line in found]), encoding="utf-8")
    tmp.replace(cached)
    return found, name


def sort_reading_order(lines: list[Line], columns: int = 1) -> list[Line]:
    """Top-to-bottom (per column when columns=2, split at the page middle)."""
    if columns == 1:
        return sorted(lines, key=lambda l: (round(l.y0, 3), l.x0))
    left = [l for l in lines if l.x0 < 0.5]
    right = [l for l in lines if l.x0 >= 0.5]
    return sorted(left, key=lambda l: (l.y0, l.x0)) + sorted(right, key=lambda l: (l.y0, l.x0))


_RAPID = None


def rapid_lines(image: Image.Image, page: int, remove_colour: bool) -> list[Line]:
    """Lines from RapidOCR (ONNX, models inside the pip package). It returns text lines with a box;
    word boxes are estimated by splitting the line box in proportion to character counts."""
    global _RAPID
    if _RAPID is None:
        from rapidocr_onnxruntime import RapidOCR  # optional dependency

        _RAPID = RapidOCR()
    import numpy as np

    clean = clean_for_ocr(image, remove_colour).convert("RGB")
    width, height = clean.size
    result, _ = _RAPID(np.asarray(clean))
    lines: list[Line] = []
    for box, text, score in result or []:
        xs = [p[0] for p in box]
        ys = [p[1] for p in box]
        x0, x1, y0, y1 = min(xs) / width, max(xs) / width, min(ys) / height, max(ys) / height
        tokens = text.split()
        total = max(1, sum(len(t) for t in tokens) + len(tokens) - 1)
        cursor, words = 0, []
        for token in tokens:
            start = x0 + (x1 - x0) * cursor / total
            cursor += len(token)
            end = x0 + (x1 - x0) * cursor / total
            cursor += 1
            words.append(Word(token, start, y0, end, y1, float(score) * 100))
        if words:
            lines.append(Line(page, words))
    return lines


def column_split(lines: list[Line]) -> float | None:
    """x of the gutter when the page (or part of it) is set in two columns, else None. Long lines
    (> 25 % of the width) must sit on both sides of the gutter and almost none may cross it."""
    long_lines = [l for l in lines if l.x1 - l.x0 > 0.25]
    best = None
    for step in range(40, 61):
        x = step / 100
        left = sum(1 for l in long_lines if l.x1 <= x + 0.01)
        right = sum(1 for l in long_lines if l.x0 >= x - 0.01)
        crossing = sum(1 for l in long_lines if l.x0 < x - 0.01 and l.x1 > x + 0.01)
        if left >= 5 and right >= 5 and crossing <= max(2, (left + right) // 10):
            score = min(left, right) - 3 * crossing
            if best is None or score > best[0]:
                best = (score, x)
    return best[1] if best else None


def _side(line: Line, split: float | None) -> str:
    if split is None or line.y1 < 0.08 or line.y0 > 0.93:
        return "S"  # running headers and page numbers belong to no column
    if line.x1 <= split + 0.01:
        return "L"
    if line.x0 >= split - 0.01:
        return "R"
    return "S"


def merge_rows(lines: list[Line], tolerance: float = 0.006) -> list[Line]:
    """Puts each page in reading order and joins lines that sit on the same visual row (a text layer
    often puts an option letter or a question number in its own line next to the text).

    Two-column parts of a page (most Reading passages) are read column by column between full-width
    lines, and rows are only joined within one column, so the columns never interleave."""
    merged: list[Line] = []
    for page in sorted({l.page for l in lines}):
        page_lines = sorted((l for l in lines if l.page == page), key=lambda l: ((l.y0 + l.y1) / 2, l.x0))
        split = column_split(page_lines)
        ordered: list[Line] = []
        band: dict[str, list[Line]] = {"L": [], "R": []}

        def flush() -> None:
            ordered.extend(band["L"] + band["R"])
            band["L"], band["R"] = [], []

        for line in page_lines:
            side = _side(line, split)
            if side == "S":
                flush()
                ordered.append(line)
            else:
                band[side].append(line)
        flush()

        rows: list[Line] = []
        row_sides: list[str] = []
        for line in ordered:
            centre = (line.y0 + line.y1) / 2
            side = _side(line, split)
            if rows and row_sides[-1] == side and abs((rows[-1].y0 + rows[-1].y1) / 2 - centre) <= tolerance:
                rows[-1].words.extend(line.words)
                rows[-1].words.sort(key=lambda w: w.x0)
            else:
                rows.append(Line(page, list(line.words)))
                row_sides.append(side)
        merged.extend(rows)
    return merged
