"""`extract`: one test + skill from a plan → test.json (+ flags) in the output folder."""

from __future__ import annotations

import json
import re
import time
from dataclasses import asdict
from pathlib import Path

from . import __version__
from . import pdf as pdfmod
from .config import resolve_path, stored_path
from . import ielts_parse
from .ielts_parse import PICTURE_TYPES, Context, parse_listening_section, parse_reading_section
from .keys import comparable, correct_answer, parse_key_lines
from .layout import merge_rows, page_lines

FIRST, SECOND = 0, 1


def book_vocabulary(pdf: Path, plan: dict, cache: Path) -> set[str]:
    """Every word of the book (text layer, or the page-map OCR of scans), without the two halves of
    line-end hyphenations, so join_text can tell "envi-ronment" from "education-related"."""
    target = cache / "vocabulary.json"
    if target.is_file():
        return set(json.loads(target.read_text(encoding="utf-8")))
    texts = []
    for page in range(1, plan["pages"] + 1):
        if plan["page_kind"][str(page)] == "digital":
            texts.append(pdfmod.text_layer(pdf, page, layout=True))  # -layout keeps "education-" at line end
        elif (cache / f"p150-{page:04d}.txt").is_file():
            texts.append((cache / f"p150-{page:04d}.txt").read_text(encoding="utf-8"))
    words: set[str] = set()
    for text in texts:
        broken = False
        for line in text.splitlines():
            tokens = re.findall(r"[A-Za-z]+(?:-[A-Za-z]+)*", line)
            ends_broken = line.rstrip().endswith("-")
            if broken and tokens:
                tokens = tokens[1:]
            if ends_broken and tokens:
                tokens = tokens[:-1]
            words.update(t.lower() for t in tokens)
            broken = ends_broken
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(sorted(words)), encoding="utf-8")
    return words


def attach_figures(sections: list[dict], pdf: Path, cache: Path, folder: Path, output_root: Path) -> None:
    """Cuts each diagram / map / flow-chart out of its page at 200 dpi (full width, between the group's
    instruction and the next group) and attaches it as the group's image_file."""
    from PIL import Image

    for section in sections:
        for group in section["groups"]:
            figure = group.pop("_figure", None)
            if not figure:
                continue
            page_png = pdfmod.render(pdf, figure["page"], 200, cache / f"p200-{figure['page']:04d}.png")
            numbers = [q["number"] for q in group["questions"]]
            target = folder / f"q{numbers[0]}-{numbers[-1]}.png"
            folder.mkdir(parents=True, exist_ok=True)
            with Image.open(page_png) as image:
                w, h = image.size
                box = (int(0.04 * w), int(figure["top"] * h), int(0.96 * w), int(figure.get("bottom", 0.94) * h))
                if box[3] - box[1] > 20:
                    piece = image.crop(box)
                    # Trim the empty margin around the drawing, keeping a little white space.
                    ink = piece.convert("L").point(lambda p: 255 if p < 200 else 0).getbbox()
                    if ink:
                        pad = 16
                        piece = piece.crop((max(0, ink[0] - pad), max(0, ink[1] - pad),
                                            min(piece.width, ink[2] + pad), min(piece.height, ink[3] + pad)))
                    piece.save(target)
                    group["image_file"] = stored_path(target, output_root)


def readers_for(kind: str) -> tuple[str, str]:
    """(first pass, second reader) for a page kind. Born-digital text is the most reliable source;
    for scans RapidOCR read our key pages better than Tesseract, so it goes first."""
    import importlib.util

    if importlib.util.find_spec("rapidocr_onnxruntime") is None:
        if kind != "digital":
            raise RuntimeError("rapidocr_onnxruntime is not installed (pip install -r requirements.txt)")
        return ("text_layer", "tesseract")
    return ("text_layer", "rapidocr") if kind == "digital" else ("rapidocr", "tesseract")


def _lines(pdf: Path, pages: list[int], plan: dict, cache: Path, reader: str):
    lines = []
    for p in pages:
        found, _ = page_lines(pdf, p, plan["page_kind"][str(p)], cache, plan["remove_colour"], reader=reader)
        lines += found
    return merge_rows(lines)


def key_numbers(question: dict) -> tuple[int, ...]:
    count = (question.get("config") or {}).get("select_count") or 1
    return tuple(range(question["number"], question["number"] + count))


def word_count(answer: str, allow_number: bool) -> int:
    return len([w for w in answer.split() if not (allow_number and re.fullmatch(r"[\d.,:/%£$€]+", w))])


def fit_word_limit(accepted: list[str], rules: dict) -> tuple[dict, list[str]]:
    """Keeps the variants the API accepts: e.g. "35 / thirty five" under ONE WORD AND/OR A NUMBER keeps "35"."""
    limit = max(rules.get("max_words") or 0, 0)
    keep = [a for a in accepted if word_count(a, bool(rules.get("allow_number"))) <= max(limit, 1 if rules.get("allow_number") else limit)]
    return {"accepted": keep}, [a for a in accepted if a not in keep]


def attach_keys(sections: list[dict], key_sets: list[dict], ctx: Context) -> None:
    first, second = key_sets
    by_number = [{n: e for k, e in ks.items() for n in k} for ks in key_sets]
    for section in sections:
        for group in section["groups"]:
            for q in group["questions"]:
                nums = key_numbers(q)
                entry = first.get(nums) or by_number[0].get(nums[0])
                other = second.get(nums) or by_number[1].get(nums[0])
                where = f"q{q['number']}.answer_key"
                if entry is None:
                    ctx.flag("block", "key_missing", where, "Answer key not found on the key page; type it in")
                    continue
                answer = correct_answer(entry, q["answer_format"])
                letters = {o["key"] for o in (group.get("options") or q.get("options") or [])}
                if answer is None and q["answer_format"] == "CHOICE" and "I" in letters and entry.raw.strip() in ("1", "|", "l", "!", "]", "["):
                    ctx.flag("review", "key_letter_i", where, f"Key read as '{entry.raw.strip()}', taken as the letter I")
                    q["answer_key"] = {"correct_answer": {"choice": "I"}, "grading_config": None, "explanation": None}
                    continue  # OCR reads the letter I as 1 or |
                roman = all(re.fullmatch(r"[ivx]+", o["key"]) for o in (group.get("options") or [{"key": "A"}]))
                if answer and roman and re.fullmatch(r"[ivxIVX]+", answer.get("choice", "")):
                    answer = {"choice": answer["choice"].lower()}  # headings keys are roman numerals
                if answer is None and other is not None and correct_answer(other, q["answer_format"]):
                    # First reader unreadable, second valid: use the second and say so.
                    entry, other = other, entry
                    answer = correct_answer(entry, q["answer_format"])
                    ctx.flag("review", "key_one_reader", where, f"First reader unreadable ('{other.raw}'); used '{entry.raw}'")
                    q["answer_key"] = {"correct_answer": answer, "grading_config": None, "explanation": None}
                    continue
                if answer is None:
                    ctx.flag("block", "key_format", where, f"Printed key '{entry.raw}' does not fit {q['answer_format']}")
                    continue
                if "accepted" in answer and (group.get("rules") or {}).get("max_words") is not None:
                    answer, dropped = fit_word_limit(answer["accepted"], group["rules"])
                    if dropped:
                        ctx.flag("info", "key_variant_dropped", where, f"Dropped variants over the word limit: {dropped}")
                    if not answer["accepted"]:
                        ctx.flag("block", "key_word_limit", where, "Every printed variant exceeds the word limit")
                        continue
                q["answer_key"] = {"correct_answer": answer, "grading_config": None, "explanation": None}
                other_answer = correct_answer(other, q["answer_format"]) if other else None
                if other_answer and roman and re.fullmatch(r"[ivxIVX]+", other_answer.get("choice", "")):
                    other_answer = {"choice": other_answer["choice"].lower()}
                if other_answer and q["answer_format"] == "MULTI_CHOICE" and len(other_answer["choices"]) < len(answer["choices"]):
                    other_answer = None  # the second reader missed one of the letters
                if other is None:
                    ctx.flag("review", "key_one_reader", where, "Only one reader found this key; check it against the book")
                elif q["answer_format"] != "TEXT" and other_answer is None:
                    # The second reader produced something that is not a valid letter/word: trust the valid one, but show it.
                    ctx.flag("review", "key_one_reader", where, f"Second reader unreadable ('{other.raw}'); kept '{entry.raw}'")
                elif (q["answer_format"] != "TEXT" and other_answer != answer) or (q["answer_format"] == "TEXT" and comparable(entry) != comparable(other)):
                    shown = ['+'.join(e.letters) if e.letters else e.raw for e in (entry, other)]
                    ctx.flag("block", "key_mismatch", where, f"Readers disagree: '{shown[0]}' vs '{shown[1]}'")


def check(sections: list[dict], skill: str, ctx: Context) -> None:
    seen: list[int] = []
    for s_i, section in enumerate(sections, 1):
        for group in section["groups"]:
            gaps = re.findall(r"\{\{gap:(\d+)\}\}", group.get("content") or "")
            first_q = group["questions"][0] if group["questions"] else None
            if first_q and first_q["type"] in PICTURE_TYPES and not group.get("image_file") and not group.get("image_object_key"):
                ctx.flag("review", "figure_missing", f"q{first_q['number']}", "This question type needs its picture (diagram, map or flow-chart)")
            for q in group["questions"]:
                nums = key_numbers(q)
                seen.extend(nums)
                key = (q.get("answer_key") or {}).get("correct_answer") or {}
                options = q.get("options") or group.get("options")
                if q["answer_format"] == "CHOICE" and "choice" in key and options and key["choice"] not in {o["key"] for o in options}:
                    ctx.flag("block", "key_not_in_options", f"q{q['number']}", f"Key {key['choice']} is not one of the options")
                rules = group.get("rules") or {}
                if q["answer_format"] == "TEXT" and rules.get("max_words") is not None:
                    for answer in key.get("accepted", []):
                        words = [w for w in answer.split() if not (rules.get("allow_number") and re.fullmatch(r"[\d.,:/%£$€]+", w))]
                        if len(words) > max(rules["max_words"], 0):
                            ctx.flag("review", "key_word_limit", f"q{q['number']}", f"Key '{answer}' has more words than the limit ({rules['max_words']})")
                if q["answer_format"] == "TEXT" and q["type"] not in ("SENTENCE_COMPLETION", "SHORT_ANSWER") and gaps and str(q["number"]) not in gaps:
                    ctx.flag("review", "gap_missing", f"q{q['number']}", "No {{gap}} token for this question in the group content")
    expected = list(range(1, 41))
    missing = [n for n in expected if n not in seen]
    dupes = sorted({n for n in seen if seen.count(n) > 1})
    if missing:
        ctx.flag("block", "numbering", "test", f"Question numbers missing: {missing}")
    if dupes:
        ctx.flag("block", "numbering", "test", f"Question numbers repeated: {dupes}")
    count = len(sections)
    if (skill == "listening" and count != 4) or (skill == "reading" and count != 3):
        ctx.flag("block", "sections", "test", f"{count} sections found for {skill}")


def extract(plan_path: Path, test_no: int, skill: str, output_root: Path) -> Path:
    started = time.time()
    plan = json.loads(plan_path.read_text(encoding="utf-8"))
    pdf = resolve_path(plan["pdf"], output_root)
    cache = output_root / plan["book"] / "cache"
    test = next(t for t in plan["tests"] if t["test_no"] == test_no)
    part_map = test[skill]["parts" if skill == "listening" else "passages"]
    ctx = Context()
    ielts_parse.VOCABULARY.clear()
    ielts_parse.VOCABULARY.update(book_vocabulary(pdf, plan, cache))
    sections = []
    for number, pages in sorted(part_map.items(), key=lambda kv: int(kv[0])):
        kind = plan["page_kind"][str(pages[0])]
        lines = _lines(pdf, pages, plan, cache, readers_for(kind)[FIRST])
        section = (parse_listening_section if skill == "listening" else parse_reading_section)(lines, int(number), ctx)
        section["provenance"] = {"pages": pages}
        sections.append(section)

    key_pages = test[skill]["key_pages"]
    key_sets = []
    for which in (FIRST, SECOND):
        lines = []
        for p in key_pages:
            reader = readers_for(plan["page_kind"][str(p)])[which]
            lines += page_lines(pdf, p, plan["page_kind"][str(p)], cache, plan["remove_colour"], reader=reader)[0]
        key_sets.append(parse_key_lines(lines))
    attach_figures(sections, pdf, cache, output_root / plan["book"] / f"t{test_no}-{skill}" / "images", output_root)
    attach_keys(sections, key_sets, ctx)
    check(sections, skill, ctx)

    book_no = re.sub(r"\D", "", plan["book"])
    doc = {
        "source": {"book": plan["book"], "pdf": plan["pdf"], "test_no": test_no, "skill": skill,
                   "pages": sorted(p for ps in part_map.values() for p in ps), "key_pages": key_pages,
                   "tool_version": __version__},
        "test": {"title": f"{f'Cambridge {book_no}' if book_no else plan['book']} — Test {test_no} — {skill.capitalize()}", "type": skill.upper(),
                 "description": None, "settings": None},
        "sections": sections,
        "flags": [dict(asdict(f), id=f"F{i}") for i, f in enumerate(ctx.flags, 1)],
        "metrics": {"pages": len({p for ps in part_map.values() for p in ps}) + len(key_pages),
                    "seconds": round(time.time() - started, 1),
                    "flags": {sev: sum(1 for f in ctx.flags if f.severity == sev) for sev in ("block", "review", "info")}},
    }
    out = output_root / plan["book"] / f"t{test_no}-{skill}" / "test.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(doc, indent=2, ensure_ascii=False), encoding="utf-8")
    tmp.replace(out)
    return out


RULE_KINDS = {"numbering", "sections", "key_not_in_options", "key_word_limit", "gap_missing", "key_missing_now", "unknown_type_now", "figure_missing"}


def recheck(doc: dict) -> dict:
    """Re-runs the rule checks on an edited test.json. Flags from the readers (OCR disagreements, keys
    read once…) stay, with their "resolved" tick; rule flags are recomputed from the current data."""
    ctx = Context()
    check(doc["sections"], doc["source"]["skill"], ctx)
    for section in doc["sections"]:
        for group in section["groups"]:
            for q in group["questions"]:
                if not q.get("answer_key"):
                    ctx.flag("block", "key_missing_now", f"q{q['number']}.answer_key", "No answer key yet")
                if q.get("type") == "UNKNOWN":
                    ctx.flag("block", "unknown_type_now", f"q{q['number']}", "Choose the question type")
    kept = [f for f in doc.get("flags", []) if f["kind"] not in RULE_KINDS and not (
        f["kind"] in ("key_missing", "key_format") and _has_key(doc, f["where"])) and not (
        f["kind"] == "unknown_type" and not _has_unknown(doc))]
    fresh = [dict(asdict(f), id=f"R{i}", resolved=False) for i, f in enumerate(ctx.flags, 1)]
    doc["flags"] = kept + fresh
    doc["metrics"]["flags"] = {sev: sum(1 for f in doc["flags"] if f["severity"] == sev and not f.get("resolved")) for sev in ("block", "review", "info")}
    return doc


def _has_key(doc: dict, where: str) -> bool:
    match = re.match(r"q(\d+)", where)
    n = int(match.group(1)) if match else -1
    return any(q["number"] == n and q.get("answer_key") for s in doc["sections"] for g in s["groups"] for q in g["questions"])


def _has_unknown(doc: dict) -> bool:
    return any(q.get("type") == "UNKNOWN" for s in doc["sections"] for g in s["groups"] for q in g["questions"])
