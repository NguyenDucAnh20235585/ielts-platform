"""IELTS parser: lines with positions → sections, groups and questions (contract §2.2–2.3).

Deterministic rules only. What the rules cannot place becomes a flag; nothing is guessed silently.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field, replace
from statistics import median

from .layout import Line

GROUP_HEADER = re.compile(r"^Questions?\s*(\d{1,2})\s*(?:[–\-—~]+|and|to)\s*(\d{1,2})\b", re.I)
SINGLE_HEADER = re.compile(r"^Question\s*(\d{1,2})\s*$", re.I)
NOISE = re.compile(r"www\.|https?://|^p\.\s*\d+|→|^\W*$|^listening test audio$|^audio$", re.I)
INSTRUCTION_START = re.compile(
    r"^(complete|choose|write|do the following|in boxes|answer the|match|look at|classify|label|which|"
    r"reading passage \d has|the reading passage has|nb\b|true\b|false\b|not given\b|yes\b|no\b|"
    r"list of|you may use|there are more|use no more|the text has)", re.I,
)
OPTION = re.compile(r"^([A-L]|i{1,3}|iv|v|vi{0,3}|ix|x|xi{0,3})\b[.)]?\s+(.+)$")
ROMAN = re.compile(r"^(i{1,3}|iv|v|vi{0,3}|ix|x|xi{0,3})$")
WORD_LIMITS = [
    (r"one word and/or a number", 1, True), (r"one word only", 1, False), (r"one word", 1, False),
    (r"no more than two words and/or a number", 2, True), (r"no more than two words", 2, False),
    (r"two words and/or a number", 2, True), (r"two words", 2, False),
    (r"no more than three words and/or a number", 3, True), (r"no more than three words", 3, False),
    (r"three words and/or a number", 3, True), (r"three words", 3, False),
    (r"a number", 0, True),
]
NUMBER_WORDS = {"TWO": 2, "THREE": 3, "FOUR": 4, "FIVE": 5}


@dataclass
class Flag:
    severity: str  # block | review | info
    kind: str
    where: str
    detail: str
    page: int | None = None
    bbox: list[float] | None = None


@dataclass
class Context:
    flags: list[Flag] = field(default_factory=list)

    def flag(self, severity: str, kind: str, where: str, detail: str, line: Line | None = None) -> None:
        self.flags.append(Flag(severity, kind, where, detail, line.page if line else None, line.bbox if line else None))


# ---------------------------------------------------------------- helpers

def is_running_header(line: Line, index_on_page: int) -> bool:
    text = re.sub(r"[^A-Za-z0-9]", "", line.text).upper()
    return index_on_page < 2 and line.y0 < 0.12 and bool(re.fullmatch(r"(TEST\d{1,2}|LISTENING|READING)", text))


def fix_ocr_digits(text: str) -> str:
    """"Questionsl-8" / "Questions 2O-26" → digits, only in a "Questions …" header."""
    if not re.match(r"^Questions?", text, re.I):
        return text
    head, rest = text[:9], text[9:]
    rest = re.sub(r"(?<=[\d\s–\-—])[lI|](?=[\d\s–\-—]|$)|^[lI|](?=[\d–\-—])", "1", rest)
    rest = re.sub(r"(?<=\d)[oO]|[oO](?=\d)", "0", rest)
    return head + rest


CONTROL = re.compile(r"[\x00-\x08\x0b-\x1f\x7f]")
PAGE_REFS = re.compile(r"(?:(?:p\.\s*)?\d{1,3}\s*){1,4}")


def strip_controls(line: Line) -> Line:
    """Text layers map some glyphs (bullets, tabs) to control characters; a drop cap can come out as
    "C <ctrl> harles". Removes them and re-joins such a split word."""
    if not any(CONTROL.search(w.text) for w in line.words):
        return line
    words = []
    for i, w in enumerate(line.words):
        if CONTROL.fullmatch(w.text) or not CONTROL.sub("", w.text):
            nxt = line.words[i + 1] if i + 1 < len(line.words) else None
            if words and nxt and re.fullmatch(r"[A-Z]", words[-1].text) and nxt.text[:1].islower():
                words[-1] = replace(words[-1], text=words[-1].text + "\x00")  # marks "join with next"
            continue
        text = CONTROL.sub("", w.text)
        if words and words[-1].text.endswith("\x00"):
            words[-1] = replace(words[-1], text=words[-1].text[:-1] + text, x1=w.x1)
        else:
            words.append(replace(w, text=text))
    words = [replace(w, text=w.text.rstrip("\x00")) for w in words]
    return Line(line.page, words)


def clean_lines(lines: list[Line]) -> list[Line]:
    """Drops running headers, page numbers, watermark URLs, cross-reference arrows and page references
    ("58  p. 123  p. 111"), and control characters inside lines."""
    out: list[Line] = []
    by_page: dict[int, int] = {}
    for line in lines:
        line = strip_controls(line)
        if not line.words:
            continue
        i = by_page.get(line.page, 0)
        by_page[line.page] = i + 1
        text = line.text.strip()
        if is_running_header(line, i) or NOISE.search(text):
            continue
        if re.fullmatch(r"\d{1,3}", text) and (line.y0 > 0.9 or line.y1 < 0.06):
            continue
        if "p." in text and PAGE_REFS.fullmatch(text):
            continue
        if line.y0 > 0.88 and len(text) < 30 and re.search(r"\bp\.\s*\d{2,3}\b", text):
            continue  # page number + cross-references at the foot of the page, with OCR noise
        out.append(line)
    return out


# Words of the whole book (see extract.book_vocabulary), used to undo line-end hyphenation correctly.
VOCABULARY: set[str] = set()


def keep_hyphen(text: str, part: str) -> bool:
    """"education-" + "related" stays "education-related"; "envi-" + "ronment" becomes "environment"."""
    head = re.search(r"([A-Za-z]+)-$", text)
    tail = re.match(r"([A-Za-z]+)(-?)", part)
    if not head or not tail:
        return False
    if tail.group(2):  # "nose-" + "to-tail"
        return True
    a, b = head.group(1).lower(), tail.group(1).lower()
    if a + b in VOCABULARY:
        return False
    if f"{a}-{b}" in VOCABULARY:
        return True
    return len(a) >= 3 and len(b) >= 3 and a in VOCABULARY and b in VOCABULARY


def join_text(lines: list[Line]) -> str:
    text = ""
    for line in lines:
        part = line.text.strip()
        if text.endswith("-") and part[:1].islower():
            text = text + part if keep_hyphen(text, part) else text[:-1] + part
        else:
            text = f"{text} {part}".strip()
    return text


def squashed(text: str) -> str:
    return re.sub(r"[^a-z/]", "", text.lower())


def word_rules(instruction: str) -> tuple[int | None, bool]:
    low = squashed(instruction)
    for pattern, words, number in WORD_LIMITS:
        if squashed(pattern) in low:
            return words, number
    return None, False


def detect_type(instruction: str) -> tuple[str, str, dict]:
    """(type, answer_format, extra) from the group instruction."""
    # OCR sometimes drops spaces ("Completethe tablebelow."): match on letters only.
    low = re.sub(r"\s+", " ", instruction.lower())
    low = low + " | " + squashed(low)
    up = low.upper()
    extra: dict = {}
    multi = re.search(r"CHOOSE\s*(TWO|THREE|FOUR|FIVE)\s*LETTERS", up)
    if multi:
        extra["select_count"] = NUMBER_WORDS[multi.group(1)]
        return "MCQ_MULTI", "MULTI_CHOICE", extra
    if "NOT GIVEN" in up and "TRUE" in up:
        return "TRUE_FALSE_NOT_GIVEN", "CHOICE", extra
    if "NOT GIVEN" in up and "YES" in up:
        return "YES_NO_NOT_GIVEN", "CHOICE", extra
    if "heading" in low:
        return "MATCHING_HEADINGS", "CHOICE", extra
    if re.search(r"which (paragraph|section) contains", low) or "contains the following information" in low:
        return "MATCHING_INFORMATION", "CHOICE", extra
    if "correct ending" in low or "sentence ending" in low:
        return "MATCHING_SENTENCE_ENDINGS", "CHOICE", extra
    letter = re.search(r"correct letter|correctletter", low)
    if re.search(r"label the (map|plan)|labelthe(map|plan)", low):
        return "MAP_PLAN_LABELLING", ("CHOICE" if letter else "TEXT"), extra
    if "label the diagram" in low or "labelthediagram" in low:
        return "DIAGRAM_LABEL_COMPLETION", "TEXT", extra
    if re.search(r"match each|look at the following|classify|list of (people|researchers|names|places)", low) or (
        re.search(r"from the box|answers from the|fromthebox|answersfromthe", low) and letter and "complete" not in low
    ) or (re.search(r"write the correct letter.{0,30}next to (?:the )?questions|writethecorrectletter.{0,12}nextto", low) and "complete" not in low):
        return "MATCHING_FEATURES", "CHOICE", extra
    if re.search(r"choose the correct letter|choosethecorrectletter", low):
        return "MCQ_SINGLE", "CHOICE", extra
    word_bank = bool(re.search(r"list of (words|phrases|words and phrases|answers)|from the box|correct letter", low))
    for phrase, qtype in (("summary", "SUMMARY_COMPLETION"), ("flow-chart", "FLOW_CHART_COMPLETION"),
                          ("flow chart", "FLOW_CHART_COMPLETION"), ("table", "TABLE_COMPLETION"),
                          ("form", "FORM_COMPLETION"), ("notes", "NOTE_COMPLETION"), ("sentences", "SENTENCE_COMPLETION")):
        if f"complete the {phrase}" in low or squashed(f"complete the {phrase}") in low or (phrase == "sentences" and "completeeachsentence" in low):
            return qtype, ("CHOICE" if word_bank and qtype in ("SUMMARY_COMPLETION", "FLOW_CHART_COMPLETION", "SENTENCE_COMPLETION") else "TEXT"), extra
    if "answer the questions" in low or "answerthequestions" in low:
        return "SHORT_ANSWER", "TEXT", extra
    return "UNKNOWN", "TEXT", extra


def option_letters_from_instruction(instruction: str) -> list[str]:
    """"has seven sections, A–G" / "Write the correct letter, A–H" → ["A", …, "H"]."""
    match = re.search(r"\b([A-L])\s*[–\-—]\s*([A-L])\b", instruction)
    if not match:
        return []
    first, last = ord(match.group(1)), ord(match.group(2))
    return [chr(c) for c in range(first, last + 1)] if first < last else []


def gap_numbers_in_line(line: Line, low: int, high: int, used: set[int]) -> list[tuple[int, int]]:
    """Indexes of words that are gap numbers: a question number followed by a blank (the dotted line,
    which a text layer does not contain) or by dots/OCR junk, or ending the line."""
    found = []
    words = line.words
    for i, word in enumerate(words):
        if not re.fullmatch(r"\d{1,2}", word.text):
            continue
        n = int(word.text)
        if not (low <= n <= high) or n in used:
            continue
        nxt = words[i + 1] if i + 1 < len(words) else None
        blank_after = nxt is None or (nxt.x0 - word.x1) > 0.05 or bool(re.fullmatch(r"[.…_·,:;'\"`~\-—oOcCe0‘’“”]+", nxt.text))
        if blank_after:
            found.append((i, n))
    return found


def line_with_gaps(line: Line, gaps: list[tuple[int, int]], token: str) -> str:
    """Line text with each gap number replaced (token "{{gap:N}}" or "______"), dropping dot junk."""
    gap_at = dict(gaps)
    parts = []
    skip_junk = False
    for i, word in enumerate(line.words):
        if i in gap_at:
            parts.append(token.replace("N", str(gap_at[i])) if "N" in token else token)
            skip_junk = True
            continue
        if skip_junk and word.text in (".", ",", ";", ":", "?"):
            parts[-1] += word.text  # "watch 19 ." → a real full stop after the gap, not leader dots
            skip_junk = False
            continue
        if skip_junk and re.fullmatch(r"[.…_·,:;'\"`~\-—oOcCe0‘’“”]+", word.text):
            continue
        skip_junk = False
        parts.append(word.text)
    text = " ".join(parts)
    return re.sub(r"\s+([,.;:?!)])", r"\1", text)


def bulletise(text: str) -> str:
    return re.sub(r"^[•●▪◦\-–−e@°*]\s+", "- ", text)


GAP_TOKEN = re.compile(r"\{\{gap:(\d+)\}\}")


def _stem(text: str, n: int) -> str:
    """Question text for gap n: its own gap as ______, the other gaps of the line as …"""
    own = text.replace(f"{{{{gap:{n}}}}}", "______")
    return re.sub(r"^- ", "", GAP_TOKEN.sub("…", own)).strip()


def format_gap_content(lines: list[str], qtype: str) -> tuple[str, dict[int, str]]:
    """Turns the physical lines of notes/forms/flow-charts into Markdown the student page renders
    (blocks split by blank lines; a block of "- " lines is a list), and gives each gap the whole
    sentence it sits in as its question text.

    - a line that continues the previous one (starts in lower case or with a gap, and the previous
      line is not finished) is joined to it: "…who are allergic" + "to {{gap:7}}";
    - the first short line without a gap is the title (### …), other short lines are sub-headings;
    - a summary is one paragraph; a table keeps one row per block (edit it into a table if needed)."""
    logical: list[str] = []
    for raw in lines:
        line = raw.strip()
        if not line:
            continue
        starts_new = line.startswith("- ") or not (line[:1].islower() or line.startswith("{{gap"))
        if logical and not starts_new and not logical[-1].rstrip().endswith((".", "?", "!")):
            logical[-1] = logical[-1].rstrip() + " " + line
        else:
            logical.append(line)
    stems: dict[int, str] = {}
    if qtype == "SUMMARY_COMPLETION":
        title = ""
        if logical and not GAP_TOKEN.search(logical[0]) and len(logical[0].split()) <= 10 and not logical[0].endswith("."):
            title, logical = f"### {logical[0]}\n\n", logical[1:]
        paragraph = " ".join(re.sub(r"^- ", "", l) for l in logical)
        for sentence in re.split(r"(?<=[.?!])\s+(?=[A-Z])", paragraph):
            for n in GAP_TOKEN.findall(sentence):
                stems[int(n)] = _stem(sentence, int(n))
        return title + paragraph, stems
    blocks: list[str] = []
    run: list[str] = []
    for i, line in enumerate(logical):
        for n in GAP_TOKEN.findall(line):
            stems[int(n)] = _stem(line, int(n))
        if line.startswith("- ") and qtype != "TABLE_COMPLETION":
            run.append(line)
            continue
        if run:
            blocks.append("\n".join(run))
            run = []
        has_gap = bool(GAP_TOKEN.search(line))
        words = len(line.split())
        if qtype != "TABLE_COMPLETION" and i == 0 and not has_gap and words <= 10:
            blocks.append("### " + line)
        elif qtype != "TABLE_COMPLETION" and not has_gap and words <= 8 and not line.endswith((".", ":", ",")):
            blocks.append(f"**{line}**")
        else:
            blocks.append(line)
    if run:
        blocks.append("\n".join(run))
    return "\n\n".join(blocks), stems


# ---------------------------------------------------------------- passage

def parse_passage(lines: list[Line], ctx: Context) -> dict:
    """Reading passage: section instruction, title, paragraphs with labels **A** …"""
    section: dict = {"title": None, "instruction": None, "content": None}
    rest = list(lines)
    if rest and re.fullmatch(r"READINGPASSAGE\d", re.sub(r"[^A-Za-z0-9]", "", rest[0].text).upper()):
        section["title"] = "Reading Passage " + re.sub(r"\D", "", rest[0].text)
        rest = rest[1:]
    instr: list[Line] = []
    while rest and (not instr or not re.search(r"below\.?$", join_text(instr))):
        if not instr and not rest[0].text.lower().startswith("you should spend"):
            break
        instr.append(rest.pop(0))
        if len(instr) > 4:
            break
    if instr:
        section["instruction"] = join_text(instr)
    if not rest:
        ctx.flag("review", "unplaced", "section.content", "No passage text found")
        return section
    heights = [l.y1 - l.y0 for l in rest]
    line_h = median(heights) if heights else 0.012
    body_x = median(l.x0 for l in rest)
    paragraphs: list[list[Line]] = []
    labels: list[str | None] = []
    title_lines: list[Line] = []
    # Title: short lines before the first long line.
    # A centred line starting with "A …" is a title ("A second attempt at …"), not paragraph A.
    while rest and len(rest[0].text.split()) <= 12 and len(title_lines) < 3 and (
            not OPTION.match(rest[0].text) or rest[0].x0 > body_x + 0.05
            or (len(rest) > 1 and re.match(r"^A\b", rest[1].text) and not rest[0].text.rstrip().endswith("."))):
        title_lines.append(rest.pop(0))
    # Paragraph breaks: a vertical gap clearly above the usual line spacing, or a short last line.
    spacing = [b.y0 - a.y1 for a, b in zip(rest, rest[1:]) if a.page == b.page and 0 <= b.y0 - a.y0 < 3 * line_h]
    usual_gap = median(spacing) if spacing else 0.0
    right = median(l.x1 for l in rest) if rest else 1.0
    # Glossary footnotes ("* cherub: …") sit at the foot of a page, inside a column: keep them for the end.
    footnotes = [l for l in rest if re.match(r"^\*{1,3}\s*[\w’' -]{1,40}:", l.text.strip()) and l.y0 > 0.75]
    rest = [l for l in rest if l not in footnotes]
    prev: Line | None = None
    for line in rest:
        words = line.text.split()
        label = None
        if words and re.fullmatch(r"[A-K]", words[0]) and (line.words[0].x0 < body_x - 0.01 or len(words) == 1):
            label = words[0]
            line = Line(line.page, line.words[1:]) if len(line.words) > 1 else None
        new_para = (
            prev is None
            or label is not None
            or (line is not None and prev.page == line.page and line.y0 - prev.y1 > usual_gap + 0.4 * line_h)
            or (line is not None and prev.x1 < right - 0.15 and prev.text.rstrip().endswith((".", "?", "!", "”", '"'))
                and line.text[:1].isupper())
            or (line is not None and line.x0 > body_x + 0.015 and prev.text.rstrip().endswith((".", "?", "!", "”", '"')))
            or (line is not None and prev.page != line.page and prev.text.rstrip().endswith((".", "?", "!", "”", '"')) and line.x0 > body_x + 0.01)
        )
        if new_para and (label is not None or paragraphs == [] or (paragraphs and paragraphs[-1])):
            paragraphs.append([])
            labels.append(label)
        if line is not None:
            paragraphs[-1].append(line)
            prev = line
    if any(labels):
        # Lettered passages: a lettered section runs until the next letter, whatever the spacing.
        merged_p: list[list[Line]] = []
        merged_l: list[str | None] = []
        for label, para in zip(labels, paragraphs):
            if label is None and merged_l and merged_l[-1] is not None:
                merged_p[-1].extend(para)
            else:
                merged_p.append(list(para))
                merged_l.append(label)
        paragraphs, labels = merged_p, merged_l
    md = []
    if title_lines:
        # A title that wraps ("…Manhattan's" / "Skyscrapers") continues on a line of up to 3 words.
        head = 1
        while head < len(title_lines) and len(title_lines[head].text.split()) <= 3 and not title_lines[head - 1].text.rstrip().endswith((".", "?", "!")):
            head += 1
        md.append("## " + join_text(title_lines[:head]))
        if len(title_lines) > head:
            md.append("*" + join_text(title_lines[head:]) + "*")
    for label, para in zip(labels, paragraphs):
        if para:
            md.append((f"**{label}** " if label else "") + join_text(para))
    md.extend(l.text.strip() for l in footnotes)
    section["content"] = "\n\n".join(md)
    return section


# ---------------------------------------------------------------- groups

# Question types answered on a picture: the picture is cut out of the page (extract.attach_figures).
PICTURE_TYPES = {"DIAGRAM_LABEL_COMPLETION", "MAP_PLAN_LABELLING", "FLOW_CHART_COMPLETION"}
FIGURE_WORD = {"DIAGRAM_LABEL_COMPLETION": "diagram", "MAP_PLAN_LABELLING": "map", "FLOW_CHART_COMPLETION": "flow-chart"}


def _figure_hint(qtype: str, header: Line, instr: list[Line], items: list[Line]) -> dict | None:
    """Page and top edge of the picture: the page holding most of the group's lines, below its instruction."""
    if qtype not in PICTURE_TYPES:
        return None
    pages = [l.page for l in items] or [header.page]
    page = max(set(pages), key=pages.count)
    above = [l.y1 for l in [header, *instr] if l.page == page]
    below = [l.y1 for l in items if l.page == page]  # the labels; page numbers and footers are already gone
    return {"page": page, "top": round(max(above) + 0.005, 4) if above else 0.05,
            "last_text": round(max(below) + 0.025, 4) if below else 0.94}


def finish_figure_groups(parsed: list[dict], raw_groups: list, ctx: Context) -> None:
    """Bottom edge of each picture (the next group's header on the same page, else the page foot), and
    question texts that point at the picture instead of the run-on text read from its labels."""
    for i, group in enumerate(parsed):
        figure = group.get("_figure")
        if not figure:
            continue
        following = raw_groups[i + 1][1] if i + 1 < len(raw_groups) else None
        limit = round(following.y0 - 0.005, 4) if following is not None and following.page == figure["page"] and following.y0 > figure["top"] else 0.94
        figure["bottom"] = min(limit, figure.pop("last_text", 0.94))
        qtype = group["questions"][0]["type"]
        numbers = [q["number"] for q in group["questions"]]
        # A flow-chart keeps its text when the gaps were found (born-digital books); on a poor scan the
        # picture is more reliable than run-together OCR text.
        lost = sum(1 for q in group["questions"] if "______" not in q["content"])
        replace_text = (qtype == "DIAGRAM_LABEL_COMPLETION"
                        or (qtype == "MAP_PLAN_LABELLING" and group["questions"][0]["answer_format"] == "TEXT")
                        or (qtype == "FLOW_CHART_COMPLETION" and lost * 2 > len(group["questions"])))
        if replace_text:
            group["content"] = None  # the picture carries the gaps
            for q in group["questions"]:
                q["content"] = f"Question {q['number']} (see the {FIGURE_WORD[qtype]})"
            gone = {f"q{n}" for n in numbers}
            ctx.flags[:] = [f for f in ctx.flags if not (f.where in gone and f.kind in ("gap_not_found", "gap_missing"))]
        if qtype == "MAP_PLAN_LABELLING" and group["questions"][0]["answer_format"] == "CHOICE" and not group.get("options"):
            letters = option_letters_from_instruction(group["instruction"])
            group["options"] = [{"key": c, "text": c} for c in letters] or None
        ctx.flags.append(Flag("review", "figure_cropped", f"q{numbers[0]}-{numbers[-1]}",
                              f"Picture cut out automatically from page {figure['page']}; check that the whole {FIGURE_WORD[qtype]} is inside",
                              figure["page"], [0.04, figure["top"], 0.96, figure["bottom"]]))

def split_groups(lines: list[Line]) -> tuple[list[Line], list[tuple[tuple[int, int], Line, list[Line]]]]:
    """(lines before the first group, [((first, last), header line, body lines)])."""
    head: list[Line] = []
    groups: list[tuple[tuple[int, int], Line, list[Line]]] = []
    for line in lines:
        text = fix_ocr_digits(line.text.strip())
        match = GROUP_HEADER.match(text) or SINGLE_HEADER.match(text)
        if match and line.x0 < 0.5:
            first = int(match.group(1))
            last = int(match.group(2)) if match.lastindex and match.lastindex >= 2 and match.group(2) else first
            remainder = text[match.end():].strip()
            if groups and groups[-1][0] == (first, last):
                continue  # the same header repeated (e.g. at the top of the next page)
            groups.append(((first, last), line, []))
            if remainder:  # "Questions 1–6 Complete the notes below." on one line
                groups[-1][2].append(Line(line.page, [w for w in line.words if w.x0 > line.words[min(2, len(line.words) - 1)].x1]))
            continue
        (groups[-1][2] if groups else head).append(line)
    return head, groups


def parse_group(numbers: tuple[int, int], header: Line, body: list[Line], ctx: Context) -> dict:
    first, last = numbers
    where = f"q{first}-{last}"
    # Instruction: leading lines that read like instructions (stop at the first item, option or box).
    instr: list[Line] = []
    i = 0
    while i < len(body):
        text = body[i].text.strip()
        starts_item = bool(re.match(rf"^({'|'.join(str(n) for n in range(first, last + 1))})\b", text))
        if starts_item or (instr and OPTION.match(text) and not INSTRUCTION_START.match(text)):
            break
        # A sentence that wraps continues on the next line ("…each of the following aspects / of The
        # Emporium's production…?"); a title or item after a finished sentence ends the instruction.
        unfinished = not instr[-1].text.rstrip().endswith((".", "?", "!", ":")) if instr else False
        # (A line in lower case after a finished sentence is not a continuation either: diagram labels
        # such as "the 1 …… wheel" often start in lower case.)
        if instr and not INSTRUCTION_START.match(text) and not unfinished:
            break
        instr.append(body[i])
        i += 1
    items = body[i:]
    instruction_text = "\n\n".join(l.text.strip() for l in instr)
    qtype, fmt, extra = detect_type(instruction_text + " " + " ".join(l.text for l in items[:3]))
    max_words, allow_number = word_rules(instruction_text)
    if qtype == "UNKNOWN":
        ctx.flag("block", "unknown_type", where, "Question type not recognised from the instruction; choose it", header)
    group: dict = {
        "instruction": f"**Questions {first}–{last}**" + (f"\n\n{instruction_text}" if instruction_text else "") if first != last else f"**Question {first}**",
        "content": None, "options": None,
        "rules": None, "image_object_key": None, "image_file": None,
        "questions": [], "provenance": {"page": header.page, "bbox": header.bbox},
    }
    figure = _figure_hint(qtype, header, instr, items)
    if figure:
        group["_figure"] = figure
    rules: dict = {}
    if fmt == "TEXT" and max_words is not None:
        rules = {"max_words": max_words, "allow_number": allow_number}
    if "any letter more than once" in instruction_text.lower():
        rules["allow_option_reuse"] = True
    group["rules"] = rules or None

    numbers_range = list(range(first, last + 1))
    if qtype == "MCQ_MULTI":
        # The question ("Which TWO statements …?") follows "Choose TWO letters" and the "Write the
        # correct letters in boxes …" line: it is the question text, not part of the instruction.
        cut = next((k + 1 for k, l in enumerate(instr) if re.search(r"choose (two|three|four)|write the correct letters", l.text, re.I)), None)
        if cut is not None:
            while cut < len(instr) and re.search(r"write the correct letters|answer sheet", instr[cut].text, re.I):
                cut += 1
            if cut < len(instr):
                items = instr[cut:] + items
                instr = instr[:cut]
                instruction_text = "\n\n".join(l.text.strip() for l in instr)
                group["instruction"] = f"**Questions {first}–{last}**\n\n{instruction_text}"
        stem, opts = [], []
        for line in items:
            m = OPTION.match(line.text.strip())
            if m and re.fullmatch(r"[A-L]", m.group(1)):
                opts.append(line)
            elif opts and len(opts[-1].words) > 1 and abs(line.x0 - opts[-1].words[1].x0) < 0.02:
                opts[-1] = Line(opts[-1].page, opts[-1].words + line.words)  # option text that wraps
            else:
                stem.append(line)
        options = [{"key": OPTION.match(l.text.strip()).group(1), "text": OPTION.match(l.text.strip()).group(2)} for l in opts]
        question = _question(first, qtype, fmt, join_text(stem) or f"Questions {first}–{last}", options or None, header)
        question["config"] = {"select_count": extra["select_count"]}  # the API wants it on the question
        group["questions"].append(question)
        if len(options) < 3:
            ctx.flag("review", "options", where, f"Only {len(options)} options found for a choose-{extra.get('select_count')} question", header)
        return group

    gap_types = {"NOTE_COMPLETION", "TABLE_COMPLETION", "FORM_COMPLETION", "FLOW_CHART_COMPLETION", "SUMMARY_COMPLETION", "DIAGRAM_LABEL_COMPLETION"}
    if qtype in gap_types:
        content_lines, option_lines, used = [], [], set()
        q_texts: dict[int, tuple[str, Line]] = {}
        for line in items:
            m = OPTION.match(line.text.strip())
            short_cells = all(len(c.text.split()) <= 6 for c in _split_option_cells(line))
            if fmt == "CHOICE" and m and re.fullmatch(r"[A-L]", m.group(1)) and short_cells and not gap_numbers_in_line(line, first, last, used):
                option_lines.append(line)
                continue
            gaps = gap_numbers_in_line(line, first, last, used)
            for _, n in gaps:
                used.add(n)
                q_texts[n] = (bulletise(line_with_gaps(line, [(idx, num) for idx, num in gaps if num == n], "______")), line)
            content_lines.append(bulletise(line_with_gaps(line, gaps, "{{gap:N}}")) if gaps else bulletise(line.text.strip()))
        content, stems = format_gap_content(content_lines, qtype)
        group["content"] = content or None
        if option_lines:
            group["options"] = _options(option_lines)
        for n in numbers_range:
            if n in q_texts:
                text, line = q_texts[n]
                group["questions"].append(_question(n, qtype, fmt, stems.get(n, text), None, line))
            else:
                group["questions"].append(_question(n, qtype, fmt, f"Gap {n}", None, header))
                ctx.flag("review", "gap_not_found", f"q{n}", f"Gap {n} not located in the content; place {{{{gap:{n}}}}} by hand", header)
        return group

    # Numbered items (TFNG/YNNG, matching, MCQ single, sentence completion, short answer).
    q_lines: dict[int, list[Line]] = {}
    q_options: dict[int, list[Line]] = {}
    shared_options: list[Line] = []
    titles: list[str] = []          # "Boat trip round Tasmania", box titles like "Opinions", list titles like "Hotels"
    current_n: int | None = None
    last_option: Line | None = None  # for option text that wraps onto the next line

    def continues_option(line: Line) -> bool:
        if last_option is None or not last_option.words or len(last_option.words) < 2:
            return False
        text_x = last_option.words[1].x0
        return abs(line.x0 - text_x) < 0.02 and 0 <= line.y0 - last_option.y1 < 0.03 and not OPTION.match(line.text.strip())

    for line in items:
        text = line.text.strip()
        m = re.match(r"^(\d{1,2})\b\.?\s*(.*)$", text)
        if m and first <= int(m.group(1)) <= last and int(m.group(1)) not in q_lines:
            current_n = int(m.group(1))
            rest_words = line.words[1:]
            q_lines[current_n] = [Line(line.page, rest_words)] if rest_words else []
            last_option = None
            continue
        opt = OPTION.match(text)
        if opt and qtype == "MCQ_SINGLE" and current_n is not None:
            q_options.setdefault(current_n, []).append(line)
            last_option = line
            continue
        if opt and qtype in ("MATCHING_HEADINGS", "MATCHING_FEATURES", "MATCHING_SENTENCE_ENDINGS", "SENTENCE_COMPLETION") and (
            current_n is None or current_n == last or ROMAN.match(opt.group(1)) or qtype == "MATCHING_SENTENCE_ENDINGS"
        ):
            shared_options.append(line)
            last_option = line
            continue
        if continues_option(line):
            (q_options[current_n] if qtype == "MCQ_SINGLE" and current_n in q_options else shared_options).append(line)
            last_option = Line(line.page, last_option.words[:1] + line.words) if last_option else None
            continue
        last_option = None
        if current_n is not None:
            q_lines[current_n].append(line)
        elif not opt and len(text.split()) <= 10 and not text.endswith("."):
            titles.append(text)
        else:
            shared_options.append(line)
    if titles:
        group["content"] = "\n\n".join(f"**{t}**" for t in titles)
    if shared_options and qtype in ("MATCHING_HEADINGS", "MATCHING_FEATURES", "MATCHING_SENTENCE_ENDINGS", "SENTENCE_COMPLETION"):
        first_option = next((k for k, l in enumerate(shared_options) if OPTION.match(l.text.strip())), None)
        group["options"] = _options(shared_options[first_option:]) if first_option is not None else None
    if qtype == "MATCHING_INFORMATION":
        letters = option_letters_from_instruction(instruction_text)
        group["options"] = [{"key": c, "text": f"Paragraph {c}"} for c in letters] or None
        if not letters:
            ctx.flag("review", "options", where, "Paragraph letters (A–?) not found in the instruction", header)
    for n in numbers_range:
        lines_n = q_lines.get(n)
        if lines_n is None:
            group["questions"].append(_question(n, qtype, fmt, f"Question {n}", None, header))
            ctx.flag("review", "missing_question", f"q{n}", f"Question {n} not found in the scan", header)
            continue
        text = join_text(lines_n)
        if qtype == "SENTENCE_COMPLETION" and fmt == "TEXT":
            text = re.sub(r"(\s*[.…_]{3,}\s*)", " {{gap}} ", text).strip() if re.search(r"[.…_]{3,}", text) else (text + " {{gap}}")
        opts = _options(q_options.get(n, [])) if qtype == "MCQ_SINGLE" else None
        if qtype == "MCQ_SINGLE" and (not opts or len(opts) < 3):
            ctx.flag("review", "options", f"q{n}", "Fewer than 3 options found", lines_n[0] if lines_n else header)
        group["questions"].append(_question(n, qtype, fmt, text or f"Question {n}", opts, lines_n[0] if lines_n else header))
    return group


def _split_option_cells(line: Line) -> list[Line]:
    """A row may hold two or three options side by side ("A cost   F speed"): split at each option
    label that follows a wide gap."""
    cells: list[Line] = []
    for i, word in enumerate(line.words):
        is_label = bool(re.fullmatch(r"[A-L]|i{1,3}|iv|v|vi{1,3}|ix|x|xi{1,3}", word.text))
        gap_before = i == 0 or word.x0 - line.words[i - 1].x1 > 0.02
        after_bare_label = bool(cells) and len(cells[-1].words) == 1 and bool(
            re.fullmatch(r"[A-L]|[ivx]{1,4}", cells[-1].words[0].text))  # "C   A greater number…": the A is text
        if not cells or (is_label and gap_before and i > 0 and not after_bare_label):
            cells.append(Line(line.page, []))
        cells[-1].words.append(word)
    return cells


def _options(lines: list[Line]) -> list[dict]:
    options = []
    for row in lines:
        for line in _split_option_cells(row):
            m = OPTION.match(line.text.strip())
            if m:
                options.append({"key": m.group(1), "text": m.group(2).strip()})
            elif options:
                options[-1]["text"] += " " + line.text.strip()
    # One option per key: when a key repeats, keep the shorter text (a word-bank entry, not a sentence).
    unique: dict[str, dict] = {}
    for o in options:
        if o["key"] not in unique or len(o["text"]) < len(unique[o["key"]]["text"]):
            unique[o["key"]] = o
    options = list(unique.values())
    # Word banks are listed in columns: A–E down the left, F–J down the right. Sort by key.
    if all(re.fullmatch(r"[A-L]", o["key"]) for o in options):
        options.sort(key=lambda o: o["key"])
    return options


def _question(n: int, qtype: str, fmt: str, content: str, options: list[dict] | None, line: Line) -> dict:
    return {
        "number": n, "type": qtype, "answer_format": fmt, "content": content.strip(),
        "options": options, "config": None, "answer_key": None,
        "provenance": {"page": line.page, "bbox": line.bbox},
    }


def _is_prose(line: Line) -> bool:
    text = line.text.strip()
    if re.match(r"^\d{1,2}\b", text) or INSTRUCTION_START.match(text) or OPTION.match(text):
        return False  # numbered statements, instructions and options are not passage text
    return len(text.split()) >= 7 and (line.x1 - line.x0) > 0.3  # a column of a two-column passage is ~0.38 wide


def _pull_passage_from_groups(head: list[Line], groups: list) -> list[Line]:
    """When the passage text sits after a group (e.g. "List of Headings" first), move the longest run
    of prose lines (with its title lines just before it) from that group back to the passage."""
    if sum(len(l.text) for l in head if _is_prose(l)) > 1500:
        return head
    best = None
    for gi, (_, _, body) in enumerate(groups):
        run_start = None
        for i, line in enumerate(body + [Line(0, [])]):
            prose = bool(line.words) and _is_prose(line)
            # Short lines inside a paragraph run (last lines, labels) do not end the run.
            if prose and run_start is None:
                run_start = i
            elif not prose and run_start is not None:
                follow = body[i:i + 2]
                if any(_is_prose(l) for l in follow):
                    continue
                if best is None or (i - run_start) > best[2] - best[1]:
                    best = (gi, run_start, i)
                run_start = None
    if not best or best[2] - best[1] < 6:
        return head
    gi, a, b = best
    body = groups[gi][2]
    while a > 0 and len(body[a - 1].text.split()) <= 12 and not GROUP_HEADER.match(body[a - 1].text) and not re.match(r"^\d{1,2}\b", body[a - 1].text):
        a -= 1  # passage title / subtitle
    moved = body[a:b]
    del body[a:b]
    return head + moved


def parse_reading_section(lines: list[Line], passage_no: int, ctx: Context) -> dict:
    head, groups = split_groups(clean_lines(lines))
    head = _pull_passage_from_groups(head, groups)
    section = parse_passage(head, ctx)
    section["title"] = section["title"] or f"Reading Passage {passage_no}"
    section["audio_object_key"] = None
    section["groups"] = [parse_group(nums, hdr, body, ctx) for nums, hdr, body in groups]
    finish_figure_groups(section["groups"], groups, ctx)
    if not groups:
        ctx.flag("block", "no_questions", f"passage{passage_no}", "No 'Questions x–y' header found")
    return section


PART_HEADER = re.compile(r"^(?:PART|SECTION)\s*([1-4])\b.*?Questions?\s*(\d{1,2})\s*(?:[–\-—~]+|and|to)\s*(\d{1,2})", re.I)


def parse_listening_section(lines: list[Line], part_no: int, ctx: Context) -> dict:
    """Listening part: "PART n Questions a–b", then groups. When the part has no separate
    "Questions x–y" header, its first group spans the part's range."""
    lines = clean_lines(lines)
    part_range = ((part_no - 1) * 10 + 1, part_no * 10)
    body: list[Line] = []
    for line in lines:
        text = re.sub(r"\s+", " ", line.text.strip())
        squashed = re.sub(r"[^A-Za-z0-9]", "", text).upper()
        m = PART_HEADER.match(text) or PART_HEADER.match(re.sub(r"(?<=\b[A-Z]) (?=[A-Z]\b)", "", text))
        if m:
            part_range = (int(m.group(2)), int(m.group(3)))
            continue
        if squashed in ("LISTENING",) or re.fullmatch(r"(PART|SECTION)[1-4]", squashed):
            continue
        body.append(line)
    head, groups = split_groups(body)
    head = [l for l in head if not re.fullmatch(r"(LISTENING|TEST\d)", re.sub(r"[^A-Za-z0-9]", "", l.text).upper())]
    if head and (not groups or groups[0][0][0] > part_range[0]):
        last = groups[0][0][0] - 1 if groups else part_range[1]
        groups.insert(0, ((part_range[0], last), head[0], head))
    section = {
        "title": f"Part {part_no}", "instruction": None, "content": None,
        "audio_object_key": None, "audio_file": None,
        "groups": [parse_group(nums, hdr, grp_body, ctx) for nums, hdr, grp_body in groups],
    }
    finish_figure_groups(section["groups"], groups, ctx)
    if not section["groups"]:
        ctx.flag("block", "no_questions", f"part{part_no}", "No questions found in this part")
    return section
