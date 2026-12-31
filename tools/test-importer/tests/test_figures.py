"""Diagram / map / flow-chart groups: the picture is cut out of the page and the questions point at it."""

from pathlib import Path

from PIL import Image
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from ielts_importer.extract import attach_figures
from ielts_importer.ielts_parse import Context, finish_figure_groups, parse_group
from ielts_importer.layout import Line, Word


def line(page: int, y: float, text: str, x: float = 0.12) -> Line:
    words, cursor = [], x
    for token in text.split():
        words.append(Word(token, cursor, y, cursor + 0.012 * len(token), y + 0.015))
        cursor += 0.012 * len(token) + 0.01
    return Line(page, words)


def test_diagram_group_points_at_its_picture():
    header = line(1, 0.10, "Questions 1–3")
    body = [line(1, 0.13, "Label the diagram below."), line(1, 0.16, "Write ONE WORD ONLY for each answer."),
            line(1, 0.30, "the 1 ………… wheel", 0.6), line(1, 0.40, "a 2 ………… which turns", 0.2), line(1, 0.55, "3 …………", 0.5)]
    ctx = Context()
    group = parse_group((1, 3), header, body, ctx)
    finish_figure_groups([group], [((1, 3), header, body)], ctx)
    assert group["_figure"]["page"] == 1 and 0.17 < group["_figure"]["top"] < 0.2 and 0.56 < group["_figure"]["bottom"] < 0.6
    assert group["content"] is None
    assert [q["content"] for q in group["questions"]] == [f"Question {n} (see the diagram)" for n in (1, 2, 3)]
    kinds = [f.kind for f in ctx.flags]
    assert "figure_cropped" in kinds and "gap_not_found" not in kinds


def test_attach_figures_cuts_and_trims_the_picture(tmp_path: Path):
    pdf = tmp_path / "page.pdf"
    c = canvas.Canvas(str(pdf), pagesize=A4)
    width, height = A4
    c.circle(width / 2, height * 0.6, 80)  # the "diagram", in the top half
    c.drawString(72, height * 0.1, "text near the foot of the page")
    c.save()
    group = {"questions": [{"number": 1}, {"number": 3}], "_figure": {"page": 1, "top": 0.2, "bottom": 0.7}}
    attach_figures([{"groups": [group]}], pdf, tmp_path / "cache", tmp_path / "out" / "images", tmp_path / "out")
    assert group["image_file"] == "images/q1-3.png" and "_figure" not in group
    with Image.open(tmp_path / "out" / "images" / "q1-3.png") as image:
        # trimmed around the circle (160 pt ≈ 444 px at 200 dpi), not the full 0.2–0.7 band of the page
        assert 420 < image.width < 520 and 420 < image.height < 520
