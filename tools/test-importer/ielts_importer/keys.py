"""Answer-key pages → answers per question number, and normalisation to our key shapes (contract §2.5).

The same parser runs on two independent readings of the key page (first pass and second reader);
any disagreement is a blocking flag, because a wrong key grades students wrongly.
"""

from __future__ import annotations

import itertools
import re
from dataclasses import dataclass

from .layout import Line, Word

ENTRY = re.compile(r"^(\d{1,2})(?:\s*(?:&|and|-|–)\s*(\d{1,2}))?[.)]?$", re.I)
SKIP_LINE = re.compile(r"^(part|section|reading passage|questions?|test\s*\d|listening|reading|academic)\b", re.I)
STOP_LINE = re.compile(r"^if you score", re.I)
LETTER = re.compile(r"^[A-L]$")


@dataclass
class KeyEntry:
    numbers: tuple[int, ...]
    raw: str            # as printed, e.g. "35 / thirty five", "(the) harbour", "IN EITHER ORDER"
    letters: list[str]  # for IN EITHER ORDER pairs: the letters listed under the entry
    page: int


def _entry_start(text: str, low: int, high: int) -> tuple[int, ...] | None:
    match = ENTRY.match(text.replace("&amp;", "&"))
    if not match:
        return None
    first = int(match.group(1))
    second = int(match.group(2)) if match.group(2) else None
    numbers = (first,) if second is None else tuple(range(first, second + 1))
    return numbers if all(low <= n <= high for n in numbers) else None


def _rows(words: list[tuple[Word, int]], tolerance: float = 0.006) -> list[list[tuple[Word, int]]]:
    """Groups words into visual rows by their vertical centre."""
    ordered = sorted(words, key=lambda wp: ((wp[0].y0 + wp[0].y1) / 2, wp[0].x0))
    rows: list[list[tuple[Word, int]]] = []
    for item in ordered:
        centre = (item[0].y0 + item[0].y1) / 2
        if rows and abs((rows[-1][-1][0].y0 + rows[-1][-1][0].y1) / 2 - centre) <= tolerance:
            rows[-1].append(item)
        else:
            rows.append([item])
    return [sorted(row, key=lambda wp: wp[0].x0) for row in rows]


def parse_key_lines(lines: list[Line], low: int = 1, high: int = 40) -> dict[tuple[int, ...], KeyEntry]:
    """Finds "N answer" cells in one or more columns.

    Text layers often split a row into a number line and an answer line, and OCR may merge two
    columns into one line, so the parser ignores the source lines: it finds the x positions where
    entry numbers line up (column anchors), splits words into columns, and reads rows per column.
    A number inside an answer ("10  35 / thirty five") is not at an anchor, so it stays part of the answer.
    """
    words = [(w, l.page) for l in lines for w in l.words]
    if not words:
        return {}
    stop_y = min((l.y0 for l in lines if STOP_LINE.match(l.text.strip())), default=2.0)
    words = [wp for wp in words if wp[0].y0 < stop_y]

    def follows_word(w: Word, page: int) -> bool:
        """True when another word on the same row ends just left of w ("2  35": 35 is the answer)."""
        mid = (w.y0 + w.y1) / 2
        return any(o is not w and p == page and o.y0 <= mid <= o.y1 and w.x0 - 0.05 <= o.x1 <= w.x0 + 0.002
                   for o, p in words)

    starts = [wp[0].x0 for wp in words if _entry_start(wp[0].text, low, high) and not follows_word(*wp)]
    clusters: dict[int, list[float]] = {}
    for x in starts:
        clusters.setdefault(round(x / 0.02), []).append(x)
    anchors = sorted(min(xs) for xs in clusters.values() if len(xs) >= 3)
    if not anchors:
        return {}
    bounds = [a - 0.015 for a in anchors] + [2.0]

    entries: dict[tuple[int, ...], KeyEntry] = {}
    for col, anchor in enumerate(anchors):
        column = [wp for wp in words if bounds[col] <= wp[0].x0 < bounds[col + 1]]
        current: KeyEntry | None = None
        open_pair: KeyEntry | None = None
        for row in _rows(column):
            texts = [wp[0].text for wp in row]
            row_text = " ".join(texts).strip()
            if SKIP_LINE.match(row_text):
                current = None
                continue
            first, page = row[0]
            numbers = _entry_start(first.text, low, high) if abs(first.x0 - anchor) <= 0.015 else None
            if numbers:
                current = KeyEntry(numbers, " ".join(texts[1:]).strip(), [], page)
                entries.setdefault(numbers, current)
                if len(numbers) > 1 or re.search(r"either\s+order", current.raw, re.I):
                    current.letters.extend(t for t in texts[1:] if LETTER.match(t))
                    open_pair = current if len(current.letters) < max(2, len(numbers)) else None
                continue
            if open_pair and LETTER.match(row_text) and len(open_pair.letters) < max(2, len(open_pair.numbers)):
                open_pair.letters.append(row_text)
                if len(open_pair.letters) >= max(2, len(open_pair.numbers)):
                    open_pair = None
    return entries


def expand_optional(text: str) -> list[str]:
    """"(the) harbour" → ["the harbour", "harbour"]; several brackets combine."""
    parts = re.split(r"(\([^)]*\))", text)
    options: list[list[str]] = []
    for part in parts:
        if part.startswith("(") and part.endswith(")"):
            # "(an/the) anchor": any of the bracketed words, or none
            options.append([alt.strip() for alt in part[1:-1].split("/") if alt.strip()] + [""])
        elif part:
            options.append([part])
    variants = []
    for combo in itertools.product(*options):
        variant = re.sub(r"\s+", " ", "".join(combo)).strip(" ,;.")
        if variant and variant not in variants:
            variants.append(variant)
    return variants


def _split_alternatives(raw: str) -> list[str]:
    """Splits at "/" and " OR " outside brackets: "(ship's) anchor/(an/the) anchor" → 2 alternatives."""
    parts, current, depth, i = [], "", 0, 0
    while i < len(raw):
        ch = raw[i]
        depth += ch == "("
        depth -= ch == ")" and depth > 0
        if depth == 0 and ch == "/":
            parts.append(current)
            current, i = "", i + 1
            continue
        if depth == 0 and raw[i:i + 4] == " OR ":
            parts.append(current)
            current, i = "", i + 4
            continue
        current += ch
        i += 1
    parts.append(current)
    return [p for p in parts if p.strip()]


def text_variants(raw: str) -> list[str]:
    """Accepted answers for a TEXT question: "/" or " OR " alternatives, optional words in brackets."""
    raw = re.sub(r"\bin either order\b", "", raw, flags=re.I)
    raw = re.sub(r"^[^\w(‘'\"£$€]+", "", raw.strip())  # OCR junk before the answer ("= anchor")
    accepted: list[str] = []
    for alternative in _split_alternatives(raw):
        for variant in expand_optional(alternative.strip()):
            if variant and variant not in accepted:
                accepted.append(variant)
    return accepted[:20]


TFNG = {"TRUE": "TRUE", "FALSE": "FALSE", "NOT GIVEN": "NOT_GIVEN", "NOTGIVEN": "NOT_GIVEN", "YES": "YES", "NO": "NO"}


def choice_value(raw: str) -> str | None:
    value = re.sub(r"\s+", " ", raw.strip().upper()).strip(" .")
    if value in TFNG:
        return TFNG[value]
    if re.fullmatch(r"[A-Z]", value):
        return value
    if re.fullmatch(r"[IVX]{1,6}", value):  # matching headings use roman numerals
        return value.lower()
    return None


def correct_answer(entry: KeyEntry, answer_format: str) -> dict | None:
    """Our answer-key shape for one entry, or None when the printed key does not fit the format."""
    if answer_format == "MULTI_CHOICE":
        letters = entry.letters or [t for t in entry.raw.split() if LETTER.match(t)]
        return {"choices": sorted(set(letters))} if letters else None
    if answer_format == "CHOICE":
        value = choice_value(entry.raw)
        return {"choice": value} if value else None
    accepted = text_variants(entry.raw)
    return {"accepted": accepted} if accepted else None


def comparable(entry: KeyEntry | None) -> str:
    """What two readings must agree on (case, spacing and stray OCR marks ignored)."""
    if entry is None:
        return "∅"
    if entry.letters:
        return "+".join(sorted(entry.letters))
    text = re.sub(r"[^a-z0-9/()]+", " ", entry.raw.lower())
    return re.sub(r"\s*/\s*", "/", text).strip()
