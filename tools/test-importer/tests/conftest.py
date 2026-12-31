import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).parent / "fixtures"))


@pytest.fixture(scope="session")
def sample(tmp_path_factory):
    """The original sample book, planned and extracted once for the whole run."""
    from sample_book import build

    from ielts_importer.extract import extract
    from ielts_importer.plan import classify, write_plan

    root = tmp_path_factory.mktemp("importer")
    pdf = build(root / "book" / "sample-book.pdf")
    out = root / "out"
    plan = classify(pdf, out, workers=2)
    plan_path = write_plan(plan, out)
    docs = {skill: json.loads(extract(plan_path, 1, skill, out).read_text(encoding="utf-8")) for skill in ("listening", "reading")}
    return {"root": root, "out": out, "pdf": pdf, "plan": plan, "plan_path": plan_path, "docs": docs}
