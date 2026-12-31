"""Builds a small book PDF laid out like a Cambridge practice book, with ORIGINAL content written for
these tests (never copy real Cambridge material into the repo). Used by the pytest suite and the UI check.

    python tests/fixtures/sample_book.py out/sample-book.pdf
"""

from __future__ import annotations

import sys
from pathlib import Path

from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

GAP = "…………………"

LISTENING = [
    ["Test 1", "LISTENING", "PART 1 Questions 1–10",
     "Complete the notes below.", "Write ONE WORD AND/OR A NUMBER for each answer.",
     "#Riverside Community Garden",
     "Example", "Meeting day: Saturday",
     f"• Location: behind the 1 {GAP}", f"• Yearly membership: £ 2 {GAP}",
     f"• Bring your own 3 {GAP} and gloves", f"• Tools are kept in the 4 {GAP}",
     f"• Contact person: Maria 5 {GAP}", f"• Next open day: 6 {GAP} May",
     f"• Children must be over 7 {GAP} years old", f"• Vegetables are sold at the 8 {GAP}",
     f"• Money is spent on new 9 {GAP}", f"• Newsletter comes out every 10 {GAP}"],
    ["PART 2 Questions 11–20", "Questions 11–14", "Choose the correct letter, A, B or C.",
     "11 What is the main aim of the town cycle scheme?", "A to reduce traffic in the centre",
     "B to improve the health of workers", "C to save money on buses",
     "12 Bikes can be borrowed for up to", "A two hours.", "B one day.", "C one week.",
     "13 Riders must first", "A pay a deposit.", "B watch a safety video.", "C show a driving licence.",
     "14 The scheme will be extended to", "A the university.", "B the hospital.", "C the railway station.",
     "Questions 15–20",
     "What does the speaker say about each of the following places?",
     "Choose SIX answers from the box and write the correct letter, A–G, next to Questions 15–20.",
     "#Comments",
     "A has recently been repainted", "B is closed on Mondays", "C has free parking",
     "D offers guided tours", "E needs more volunteers", "F has a new café", "G is only open in summer",
     "#Places",
     f"15 the library {GAP}", f"16 the old mill {GAP}", f"17 the sports hall {GAP}",
     f"18 the museum {GAP}", f"19 the boat house {GAP}", f"20 the market hall {GAP}"],
    ["PART 3 Questions 21–30", "Questions 21 and 22", "Choose TWO letters, A–E.",
     "Which TWO problems did the students have with their survey?",
     "A too few people replied", "B the questions were unclear", "C the deadline was too short",
     "D the software stopped working", "E some answers were lost",
     "Questions 23 and 24", "Choose TWO letters, A–E.",
     "Which TWO changes will they make to their report?",
     "A add more charts", "B shorten the introduction", "C include interview quotes",
     "D remove the second survey", "E compare results with last year",
     "Questions 25–30", "Complete the sentences below.", "Write ONE WORD ONLY for each answer.",
     f"25 The tutor suggests reading an article about {GAP} habits.",
     f"26 The students will meet again in the {GAP}.",
     f"27 Their final report must include a {GAP} of sources.",
     f"28 The presentation should last no longer than {GAP} minutes.",
     f"29 Each student will describe one {GAP} of the project.",
     f"30 They plan to ask a {GAP} for feedback."],
    ["PART 4 Questions 31–40", "Complete the notes below.", "Write ONE WORD ONLY for each answer.",
     "#Urban bees",
     f"• Bees in cities often live on 31 {GAP}", f"• City gardens offer a wide 32 {GAP} of flowers",
     f"• Bees need a steady supply of 33 {GAP}", f"• Pollution can damage their 34 {GAP}",
     f"• Some councils now plant flowers beside 35 {GAP}", f"• Beekeepers must register with the 36 {GAP}",
     f"• Honey from cities may contain less 37 {GAP}", f"• Rooftop hives are checked every 38 {GAP}",
     f"• Researchers attach tiny 39 {GAP} to some bees", f"• The project will finish in 40 {GAP}"],
]

PASSAGE_1 = [
    "READING", "READING PASSAGE 1",
    "You should spend about 20 minutes on Questions 1–13, which are based on Reading Passage 1 below.",
    "#The lighthouse keepers of the north coast",
    "For almost two centuries, lighthouses along the north coast were run by keepers who lived beside the",
    "lamps with their families. Their main duty was to keep the light burning from sunset to sunrise, but",
    "they also recorded the weather, rescued sailors and repaired the buildings after storms.",
    "",
    "The work was lonely. Supplies arrived by boat once a fortnight, and in bad winters the boats could not",
    "land for many weeks. Keepers grew vegetables in small walled gardens and kept goats for milk. Children",
    "were usually taught at home, although some stations had a visiting teacher in the summer months.",
    "",
    "Automation began in the 1960s. Electric lamps, controlled by timers and later by radio signals, made",
    "full-time keepers unnecessary. The last keeper on the coast left his station in 1998. Today several of",
    "the old cottages have been turned into holiday homes, and one houses a small museum of keepers' lives.",
]
QUESTIONS_1 = [
    "Questions 1–7",
    "Do the following statements agree with the information given in Reading Passage 1?",
    "In boxes 1–7 on your answer sheet, write",
    "TRUE if the statement agrees with the information",
    "FALSE if the statement contradicts the information",
    "NOT GIVEN if there is no information on this",
    "1 Keepers were only responsible for the light.",
    "2 Families often lived at the lighthouse.",
    "3 Supply boats came every week.",
    "4 Keepers produced some of their own food.",
    "5 Most keepers enjoyed the isolation.",
    "6 Automation started in the 1960s.",
    "7 The museum is open all year.",
    "Questions 8–13",
    "Complete the notes below.",
    "Choose ONE WORD ONLY from the passage for each answer.",
    "#Life at the lighthouse",
    f"• Keepers recorded the 8 {GAP}",
    f"• Supplies came by 9 {GAP}",
    f"• Families kept 10 {GAP} for milk",
    f"• Children were taught at 11 {GAP}",
    f"• Lamps were later controlled by 12 {GAP}",
    f"• Some cottages are now holiday 13 {GAP}",
]

KEYS_LISTENING = [
    "Listening and Reading answer keys", "TEST 1", "LISTENING", "<COLS>",
    "Part 1, Questions 1–10", "1 church", "2 35", "3 spade", "4 shed", "5 Cole", "6 14", "7 10", "8 gate",
    "9 seeds", "10 month",
    "Part 2, Questions 11–20", "11 A", "12 B", "13 B", "14 C", "15 F", "16 D", "17 B", "18 A", "19 G", "20 E",
    "<COL2>",
    "Part 3, Questions 21–30", "21&22 IN EITHER ORDER", "A", "E", "23&24 IN EITHER ORDER", "C", "E",
    "25 sleep", "26 library", "27 list", "28 ten / 10", "29 stage", "30 lecturer",
    "Part 4, Questions 31–40", "31 roofs", "32 range", "33 water", "34 wings", "35 roads", "36 council",
    "37 sugar", "38 week", "39 sensors", "40 spring",
]
KEYS_READING = [
    "TEST 1", "READING", "Reading Passage 1, Questions 1–13", "1 FALSE", "2 TRUE", "3 FALSE", "4 TRUE",
    "5 NOT GIVEN", "6 TRUE", "7 NOT GIVEN", "8 weather", "9 boat", "10 goats", "11 home", "12 radio", "13 homes",
]


def draw_page(c: canvas.Canvas, lines: list[str], page_no: int) -> None:
    width, height = A4
    y = height - 60
    column_x, column_top = 0, y
    for line in lines:
        if line == "<COLS>":
            column_top = y
            continue
        if line == "<COL2>":
            column_x, y = 260, column_top
            continue
        if line == "":
            y -= 10
            continue
        heading = line.startswith("#") or line in ("LISTENING", "READING") or line.startswith(("Test ", "TEST ", "PART ", "READING PASSAGE", "Questions "))
        text = line.lstrip("#")
        size = 16 if line.startswith("Test ") else 11
        c.setFont("Helvetica-Bold" if heading else "Helvetica", size)
        x = 88 if text[:1] in "•ABCDEFG" and not heading and len(text) <= 60 and column_x == 0 and "<" not in text else 72
        c.drawString(x + column_x, y, text)
        y -= size + 7
    c.setFont("Helvetica", 9)
    c.drawString(width / 2, 30, str(page_no))
    c.showPage()


def build(out: Path) -> Path:
    out.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(out), pagesize=A4)
    pages = [["Contents", "Introduction 4", "Test 1 10", "Answer keys 30"],
             *LISTENING, PASSAGE_1, QUESTIONS_1,
             ["WRITING", "WRITING TASK 1", "You should spend about 20 minutes on this task."],
             KEYS_LISTENING, KEYS_READING]
    for i, lines in enumerate(pages, 1):
        draw_page(c, lines, i)
    c.save()
    return out


if __name__ == "__main__":
    print(build(Path(sys.argv[1] if len(sys.argv) > 1 else "out/sample-book.pdf")))
