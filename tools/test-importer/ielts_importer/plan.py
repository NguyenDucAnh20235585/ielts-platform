"""`plan`: classify every page of a book and write <book>.plan.json for the operator to check.

Books differ (Cambridge 7–21): "SECTION 1" vs "PART 1", test numbers 1–4 or 5–8, running headers
that alternate between "Test N" and the skill name, letter-spaced headings in some text layers.
The classifier is a small state machine over page markers; every guess it cannot back with a marker
is listed as a warning, and the operator fixes plan.json by hand if needed.
"""

from __future__ import annotations

import json
import re
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image

from . import __version__
from . import pdf as pdfmod
from .config import stored_path
from .images import saturated_fraction
from .ocr import tesseract

AUDIO_EXTENSIONS = {".mp3", ".m4a", ".wav", ".ogg"}


def squash(text: str) -> str:
    """Upper-case letters and digits only: survives letter-spaced headings ("R E A D ING")."""
    return re.sub(r"[^A-Z0-9]", "", text.upper())


@dataclass
class Markers:
    test_no: int | None = None          # "Test 3" running header / title
    skill: str | None = None            # listening / reading / writing / speaking
    part: int | None = None             # Listening "PART 2" / "SECTION 2"
    passage_start: bool = False         # "You should spend about 20 minutes on Questions …"
    passage_no: int | None = None       # "READING PASSAGE 2" heading line
    question_ranges: list[tuple[int, int]] = field(default_factory=list)
    keys_heading: bool = False
    scripts_heading: bool = False
    back_matter: bool = False
    general_training: bool = False
    contents: bool = False
    key_test_no: int | None = None
    key_skills: list[str] = field(default_factory=list)
    key_lines: int = 0  # lines shaped like "12 harbour" (answer-key entries)


URL_LIKE = re.compile(r"www\.|https?://|\.(?:com|net|org|vn|cn)\b", re.I)
QUESTION_RANGE = re.compile(r"Questions?\s*(\d{1,2})\s*(?:[–\-—~]+|and|to)\s*(\d{1,2})", re.I)


def detect_markers(text: str) -> Markers:
    # Drop watermark/banner lines (e.g. a site URL printed on every page) and OCR crumbs before reading headings.
    lines = [
        line.strip()
        for line in text.splitlines()
        if len(re.sub(r"[^A-Za-z0-9]", "", line)) >= 3 and not URL_LIKE.search(line)
    ]
    top = " ".join(lines[:8])
    top_sq = squash(top)
    all_sq = squash(text)
    m = Markers()

    heading_lines = [squash(line) for line in lines[:4]]
    for line_sq in heading_lines:
        head = re.fullmatch(r"TEST([1-9])(?:LISTENING|READING|WRITING|SPEAKING)?", line_sq)
        if head:
            m.test_no = int(head.group(1))
            break
    # Skill only from heading lines (a running header or a title), never from body text.
    for line_sq in heading_lines:
        line_sq = re.sub(r"^TEST[1-9]", "", line_sq)
        for skill in ("LISTENING", "READING", "WRITING", "SPEAKING"):
            if line_sq == skill or (skill == "READING" and re.fullmatch(r"READINGPASSAGE[1-3]", line_sq)) or (
                skill == "WRITING" and re.fullmatch(r"WRITINGTASK[12]", line_sq)
            ):
                m.skill = skill.lower()
                break
        if m.skill:
            break
    part = re.search(r"(?:PART|SECTION)([1-4])QUESTIONS?", all_sq)
    if part:
        m.part = int(part.group(1))
    m.passage_start = bool(re.search(r"YOUSHOULDSPEND(?:ABOUT)?20MINUTESONQUESTIONS", all_sq))
    split_head = re.search(r"READINGPASSAGE([1-3])YOUSHOULDSPEND", squash(" ".join(lines[:8])))
    if split_head:  # heading broken over lines: "READING | PASSAGE 3 | You should spend …"
        m.passage_no = int(split_head.group(1))
    for line_sq in heading_lines:
        passage_head = re.fullmatch(r"(?:TEST[1-9])?READINGPASSAGE([1-3])", line_sq)
        if passage_head:
            m.passage_no = int(passage_head.group(1))
    m.question_ranges = [(int(a), int(b)) for a, b in QUESTION_RANGE.findall(text) if int(a) <= int(b) <= 40]
    head_sq = squash(" ".join(lines[:3]))  # headings only, never instructions like "on your answer sheet"
    m.keys_heading = "ANSWERKEY" in head_sq
    m.scripts_heading = any(word in head_sq for word in ("AUDIOSCRIPT", "TAPESCRIPT", "RECORDINGSCRIPT", "TRANSCRIPT"))
    m.back_matter = any(
        word in head_sq for word in ("SAMPLEWRITINGANSWER", "SAMPLEANSWER", "MODELANSWER", "ACKNOWLEDGEMENT")
    ) or any(re.fullmatch(r"(?:IELTS)?(?:LISTENING|READING)?ANSWERSHEET", line_sq) for line_sq in heading_lines)
    m.general_training = "NERALTRAINING" in head_sq
    m.contents = any(line_sq.startswith("CONTENTS") for line_sq in heading_lines)  # tolerate OCR dropping the G
    key_test = re.search(r"TEST([1-9])(?!\d)", all_sq.replace("LISTENINGANDREADINGANSWERKEYS", ""))
    if key_test:
        m.key_test_no = int(key_test.group(1))
    body = all_sq.replace("LISTENINGANDREADINGANSWERKEYS", "").replace("LISTENINGANDREADING", "")
    top = [squash(line) for line in text.splitlines() if len(squash(line)) >= 3 and not URL_LIKE.search(line)][:6]

    def key_skill(skill: str) -> bool:
        # A heading line near the top, or an unmistakable sub-heading; not a word inside an answer ("reading room").
        word = skill.upper()
        if any(line in (word, "ACADEMIC" + word) or re.match(word + r"(?:PASSAGE|SECTION|PART)\d", line) for line in top):
            return True
        pattern = r"READINGPASSAGE|ACADEMICREADING" if skill == "reading" else r"LISTENING(?:SECTION|PART)[1-4]"
        return re.search(pattern, body) is not None

    m.key_skills = [s for s in ("listening", "reading") if key_skill(s)]
    m.key_lines = sum(1 for line in text.splitlines()
                      if (e := re.match(r"\s*(\d{1,2})\s*[.)]?\s+\S", line)) and 1 <= int(e.group(1)) <= 40)
    return m


def book_slug(pdf: Path) -> str:
    for name in (pdf.parent.name, pdf.stem):
        digits = re.findall(r"\d{1,2}", name)
        if digits:
            return f"c{int(digits[-1])}"
    return re.sub(r"[^a-z0-9]+", "-", pdf.stem.lower()).strip("-")


def audio_index(path: Path) -> int | None:
    match = re.search(r"(?:test|t)[\s._-]*(\d)(?!\d)", path.stem, re.I) or re.search(r"(\d)(?!.*\d)", path.stem)
    return int(match.group(1)) if match else None


def find_audio(folder: Path) -> list[Path]:
    return sorted(p for p in folder.iterdir() if p.suffix.lower() in AUDIO_EXTENSIONS)


def page_text_for_markers(pdf: Path, page: int, kind: str, cache: Path) -> str:
    if kind in ("digital", "ocr_layer"):
        return pdfmod.text_layer(pdf, page, layout=False)
    cached = cache / f"p150-{page:04d}.txt"
    if cached.is_file():
        return cached.read_text(encoding="utf-8")
    png = pdfmod.render(pdf, page, 150, cache / f"p150-{page:04d}.png", gray=True)
    with Image.open(png) as image:
        text = tesseract(image, psm=3)
    tmp = cached.with_suffix(".txt.tmp")
    tmp.write_text(text, encoding="utf-8")
    tmp.replace(cached)
    return text


def classify(pdf: Path, output_root: Path, audio_folder: Path | None = None, workers: int = 4,
             progress=None) -> dict:
    """progress(done, total) is called while pages are read (the review app shows it)."""
    slug = book_slug(pdf)
    cache = output_root / slug / "cache"
    pages = pdfmod.page_count(pdf)
    print(f"[plan] {pdf.name}: {pages} pages → {slug}")

    sources = {p: pdfmod.page_source(pdf, p) for p in range(1, pages + 1)}

    def work(page: int) -> tuple[int, Markers]:
        return page, detect_markers(page_text_for_markers(pdf, page, sources[page].kind, cache))

    markers: dict[int, Markers] = {}
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for i, (page, found) in enumerate(pool.map(work, range(1, pages + 1)), 1):
            markers[page] = found
            if progress:
                progress(i, pages)
            if i % 20 == 0 or i == pages:
                print(f"[plan]   read {i}/{pages} pages")

    tests: dict[int, dict] = {}
    ignored: dict[str, list[int]] = {k: [] for k in ("front", "writing", "speaking", "scripts", "back", "general_training")}
    warnings: list[str] = []
    mode, test_no, skill, part, passage = "front", None, None, None, 0
    key_test: int | None = None
    last_key_skills: list[str] = []
    gt_keys = False

    def test_entry(n: int) -> dict:
        return tests.setdefault(n, {
            "test_no": n,
            "listening": {"parts": {}, "key_pages": [], "audio": None, "audio_cuts": None},
            "reading": {"passages": {}, "key_pages": []},
        })

    for page in range(1, pages + 1):
        m = markers[page]
        if m.general_training and mode != "keys":
            mode = "gt"
        if m.scripts_heading:
            mode = "scripts"
        # Keys follow the audioscripts; OCR sometimes breaks the "answer keys" heading, so a scripts page
        # made of numbered entries also opens the keys.
        if (m.keys_heading or (mode == "scripts" and m.key_lines >= 12)) and tests and mode != "keys" and not m.contents:
            mode, gt_keys = "keys", False
        if m.back_matter and tests and mode != "keys":
            mode = "back"
        if (mode in ("front", "test") and m.test_no is None and (m.skill == "listening" or m.part == 1) and not m.contents
                and (1, 10) in m.question_ranges and (skill == "reading" or test_no is None)):
            # "Listening … Questions 1–10" can only open a new test, even when OCR garbled "TEST n"
            # (e.g. a decoration read as "TEST14"): number it after the previous test.
            m.test_no = (max(tests) + 1) if tests else 1
            warnings.append(f"page {page}: test number not read; assumed Test {m.test_no}")
        # Some books print the Writing sample answers inside each test ("back" matter in the middle), so a
        # new test may also start from there, but only with a test number not seen yet.
        reopen = mode == "back" and m.test_no is not None and m.test_no not in tests
        if (mode in ("front", "test") or reopen) and m.test_no is not None and (test_no is None or m.test_no != test_no):
            # A new test starts with its Listening part 1 page: require "PART/SECTION 1" or "Questions 1–…",
            # so a contents page that merely lists "Test 1 … Listening" never starts one.
            starts_part_one = m.part == 1 or any(first == 1 for first, _ in m.question_ranges)
            if m.skill in (None, "listening") and starts_part_one and not m.contents:
                mode, test_no, skill, part, passage = "test", m.test_no, "listening", None, 0

        if mode == "front":
            ignored["front"].append(page)
            continue
        if mode in ("scripts", "back", "gt"):
            ignored["general_training" if mode == "gt" else mode].append(page)
            continue
        if mode == "keys":
            if m.back_matter or not (m.keys_heading or m.key_lines >= 8 or m.key_skills):  # e.g. the back cover
                ignored["back"].append(page)
                continue
            if m.general_training:
                gt_keys = True  # General Training keys follow the Academic ones; skip them
            if gt_keys and m.key_test_no is None:
                ignored["general_training"].append(page)
                continue
            skills_here = m.key_skills or ["listening", "reading"]
            if m.key_test_no is not None and m.key_test_no in tests:
                key_test = m.key_test_no
            else:
                # No readable "TEST n" (e.g. a graphic header): keys follow the test order,
                # each test starting with its Listening key.
                ordered_tests = sorted(tests)
                if key_test is None:
                    key_test = ordered_tests[0]
                elif "listening" in skills_here and last_key_skills != ["listening"]:
                    later = [n for n in ordered_tests if n > key_test]
                    if later:
                        key_test = later[0]
                warnings.append(f"page {page}: answer key assigned to test {key_test} by order (no TEST heading read)")
            entry = test_entry(key_test)
            for skill_name in skills_here:
                if page not in entry[skill_name]["key_pages"]:
                    entry[skill_name]["key_pages"].append(page)
            last_key_skills = skills_here
            continue

        # mode == "test"
        if m.skill:
            if m.skill != skill and m.skill == "reading":
                passage = 0
            skill = m.skill
        if skill in ("writing", "speaking"):
            ignored[skill].append(page)
            continue
        entry = test_entry(test_no)
        if skill == "listening":
            if m.part:
                part = m.part
            elif m.question_ranges:
                part = min(4, (m.question_ranges[0][0] - 1) // 10 + 1)
            if part is None:
                part = 1
                warnings.append(f"page {page}: Listening part guessed as 1 (no marker)")
            entry["listening"]["parts"].setdefault(str(part), []).append(page)
        elif skill == "reading":
            if m.passage_no:
                passage = m.passage_no
            elif m.passage_start:
                passage += 1
            if passage == 0:
                passage = 1
                warnings.append(f"page {page}: Reading passage guessed as 1 (no marker)")
            entry["reading"]["passages"].setdefault(str(passage), []).append(page)

    # Sanity checks the operator should look at.
    for n, entry in sorted(tests.items()):
        parts = entry["listening"]["parts"]
        passages = entry["reading"]["passages"]
        if sorted(parts) != ["1", "2", "3", "4"]:
            warnings.append(f"test {n}: Listening parts found {sorted(parts)} (expected 1–4)")
        if sorted(passages) != ["1", "2", "3"]:
            warnings.append(f"test {n}: Reading passages found {sorted(passages)} (expected 1–3)")
        for skill_name in ("listening", "reading"):
            if not entry[skill_name]["key_pages"]:
                warnings.append(f"test {n}: no {skill_name} answer-key page found")

    # Audio: one file per test; book 12 numbers its tests 5–8 while files say 1–4, so map by order if needed.
    folder = audio_folder or pdf.parent
    audio = find_audio(folder) if folder.is_dir() else []
    ordered = sorted(tests)
    by_index = {audio_index(a): a for a in audio}
    for k, n in enumerate(ordered, 1):
        chosen = by_index.get(n) if set(by_index) >= set(ordered) else by_index.get(k)
        tests[n]["listening"]["audio"] = stored_path(chosen, output_root) if chosen else None
        if not chosen:
            warnings.append(f"test {n}: no audio file matched")

    # Coloured watermark? It sits on every page, unlike a colour picture on one page.
    # Only the OCR second reader uses this (see images.clean_for_ocr).
    test_pages = [p for n in ordered for pl in tests[n]["reading"]["passages"].values() for p in pl]
    sample = test_pages[:: max(1, len(test_pages) // 6)][:6]
    fractions = []
    for p in sample:
        png = pdfmod.render(pdf, p, 72, cache / f"p72-{p:04d}.png")
        with Image.open(png) as image:
            fractions.append(saturated_fraction(image))
    remove_colour = len(fractions) >= 3 and min(fractions) > 0.02

    kinds = [s.kind for s in sources.values()]
    return {
        "book": slug,
        "pdf": stored_path(pdf, output_root),
        "pages": pages,
        "created": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "tool_version": __version__,
        "page_sources": {k: kinds.count(k) for k in ("digital", "ocr_layer", "scan")},
        "page_kind": {str(p): s.kind for p, s in sources.items()},
        "remove_colour": remove_colour,
        "tests": [tests[n] for n in ordered],
        "ignored": ignored,
        "warnings": warnings,
    }


def write_plan(plan: dict, output_root: Path) -> Path:
    path = output_root / plan["book"] / f"{plan['book']}.plan.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(plan, indent=2, ensure_ascii=False), encoding="utf-8")
    return path


def summary(plan: dict) -> str:
    rows = [f"Book {plan['book']} — {plan['pages']} pages — sources {plan['page_sources']} — remove_colour={plan['remove_colour']}"]
    for t in plan["tests"]:
        lp = {k: v for k, v in sorted(t["listening"]["parts"].items())}
        rp = {k: v for k, v in sorted(t["reading"]["passages"].items())}
        audio = Path(t["listening"]["audio"]).name if t["listening"]["audio"] else "—"
        rows.append(
            f"  Test {t['test_no']}: Listening {lp} keys {t['listening']['key_pages']} audio {audio}\n"
            f"          Reading   {rp} keys {t['reading']['key_pages']}"
        )
    if plan["warnings"]:
        rows.append("  Warnings:")
        rows += [f"   - {w}" for w in plan["warnings"]]
    return "\n".join(rows)
