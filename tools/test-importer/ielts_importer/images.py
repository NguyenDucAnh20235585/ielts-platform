"""Image helpers: cleaning for OCR, cropping."""

from __future__ import annotations

import numpy as np
from PIL import Image, ImageFilter


def saturated_fraction(image: Image.Image) -> float:
    """Share of clearly coloured pixels — high on pages with coloured watermarks."""
    hsv = np.asarray(image.convert("RGB").convert("HSV"), dtype=np.uint8)
    return float(np.mean((hsv[..., 1] > 70) & (hsv[..., 2] > 60)))


def clean_for_ocr(image: Image.Image, remove_colour: bool) -> Image.Image:
    """Grayscale copy for the second reader. Optionally whitens coloured marks (watermarks, banners).

    The vision model gets the original page; only OCR uses this copy, so a coloured heading
    removed here can never change the extracted test.
    """
    rgb = image.convert("RGB")
    if remove_colour:
        hsv = np.asarray(rgb.convert("HSV"), dtype=np.uint8)
        arr = np.asarray(rgb).copy()
        arr[(hsv[..., 1] > 60) & (hsv[..., 2] > 50)] = 255
        rgb = Image.fromarray(arr)
    gray = rgb.convert("L")
    # 1-bit scans carry salt-and-pepper speckles that OCR reads as punctuation.
    if image.mode == "1" or len(set(gray.getextrema())) == 2:
        gray = gray.filter(ImageFilter.MedianFilter(3))
    return gray


def crop_relative(image: Image.Image, bbox: tuple[float, float, float, float], pad: float = 0.01) -> Image.Image:
    """Crops a box given as fractions of the page (x0, y0, x1, y1)."""
    x0, y0, x1, y1 = bbox
    width, height = image.size
    box = (
        max(0, int((min(x0, x1) - pad) * width)),
        max(0, int((min(y0, y1) - pad) * height)),
        min(width, int((max(x0, x1) + pad) * width)),
        min(height, int((max(y0, y1) + pad) * height)),
    )
    return image.crop(box)
