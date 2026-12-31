"""Second reader: text from a real PDF text layer, or Tesseract on a cleaned page image."""

from __future__ import annotations

import os
import subprocess
from pathlib import Path

from PIL import Image

from . import pdf as pdfmod
from .images import clean_for_ocr


def tesseract(image: Image.Image, psm: int = 3) -> str:
    """Runs the Tesseract CLI (eng) on an in-memory image."""
    import io

    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    # One thread per Tesseract process: the callers already run pages in parallel.
    env = {**os.environ, "OMP_THREAD_LIMIT": "1"}
    result = subprocess.run(
        ["tesseract", "stdin", "stdout", "-l", "eng", "--psm", str(psm)],
        input=buffer.getvalue(),
        capture_output=True,
        env=env,
    )
    if result.returncode != 0:
        raise RuntimeError(f"tesseract failed: {result.stderr.decode(errors='replace')[:300]}")
    return result.stdout.decode("utf-8", errors="replace")


def second_reader_text(pdf: Path, page: int, page_png: Path, source_kind: str, remove_colour: bool) -> tuple[str, str]:
    """Returns (text, reader) for one page. A born-digital text layer is the most reliable source."""
    if source_kind == "digital":
        return pdfmod.text_layer(pdf, page, layout=False), "text_layer"
    with Image.open(page_png) as image:
        return tesseract(clean_for_ocr(image, remove_colour)), "tesseract"
