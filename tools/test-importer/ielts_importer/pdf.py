"""PDF access through the poppler command-line tools (pdfinfo, pdftoppm, pdftotext, pdfimages)."""

from __future__ import annotations

import os
import re
import subprocess
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path


def _run(args: list[str]) -> str:
    result = subprocess.run(args, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if result.returncode != 0:
        raise RuntimeError(f"{args[0]} failed: {result.stderr.strip()[:300]}")
    return result.stdout


@lru_cache(maxsize=64)
def page_count(pdf: Path) -> int:
    match = re.search(r"^Pages:\s+(\d+)", _run(["pdfinfo", str(pdf)]), re.M)
    if not match:
        raise RuntimeError(f"Cannot read the page count of {pdf}")
    return int(match.group(1))


def page_size_pts(pdf: Path, page: int) -> tuple[float, float]:
    out = _run(["pdfinfo", "-f", str(page), "-l", str(page), str(pdf)])
    match = re.search(r"Page\s+\d+\s+size:\s+([\d.]+)\s+x\s+([\d.]+)", out) or re.search(
        r"Page size:\s+([\d.]+)\s+x\s+([\d.]+)", out
    )
    if not match:
        raise RuntimeError(f"Cannot read the size of page {page}")
    return float(match.group(1)), float(match.group(2))


def render(pdf: Path, page: int, dpi: int, out_png: Path, gray: bool = False) -> Path:
    """Renders one page to PNG (cached on disk)."""
    if out_png.is_file():
        return out_png
    out_png.parent.mkdir(parents=True, exist_ok=True)
    args = ["pdftoppm", "-r", str(dpi), "-f", str(page), "-l", str(page), "-png", "-singlefile"]
    if gray:
        args.append("-gray")
    # Write under a temporary name and rename, so an interrupted run never leaves half a PNG in the cache.
    tmp_stem = out_png.with_name(f".{out_png.stem}.{os.getpid()}.tmp")
    _run([*args, str(pdf), str(tmp_stem)])
    os.replace(tmp_stem.with_suffix(".tmp.png"), out_png)
    return out_png


def text_layer(pdf: Path, page: int, layout: bool = True) -> str:
    args = ["pdftotext", "-f", str(page), "-l", str(page), "-enc", "UTF-8"]
    if layout:
        args.append("-layout")
    return _run([*args, str(pdf), "-"])


@dataclass(frozen=True)
class PageSource:
    """Where trustworthy text for a page comes from."""

    kind: str  # "digital" (real text layer), "ocr_layer" (scan with an OCR layer) or "scan" (image only)
    text_chars: int
    image_coverage: float


def page_source(pdf: Path, page: int) -> PageSource:
    chars = len(re.sub(r"\s+", "", text_layer(pdf, page, layout=False)))
    width_pts, height_pts = page_size_pts(pdf, page)
    page_area_in2 = (width_pts / 72) * (height_pts / 72)
    coverage = 0.0
    for line in _run(["pdfimages", "-f", str(page), "-l", str(page), "-list", str(pdf)]).splitlines()[2:]:
        cols = line.split()
        if len(cols) < 14 or cols[2] != "image":
            continue
        try:
            w_px, h_px, xppi, yppi = int(cols[3]), int(cols[4]), float(cols[12]), float(cols[13])
        except ValueError:
            continue
        if xppi > 0 and yppi > 0:
            coverage = max(coverage, (w_px / xppi) * (h_px / yppi) / page_area_in2)
    if chars < 80:
        kind = "scan"
    elif coverage > 0.8:
        kind = "ocr_layer"
    else:
        kind = "digital"
    return PageSource(kind=kind, text_chars=chars, image_coverage=round(coverage, 2))
