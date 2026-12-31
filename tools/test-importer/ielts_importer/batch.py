"""Batch commands: a whole book in one go, re-checking an edited test.json, and comparing a result with
the PDF text layer. Used from the command line (python -m ielts_importer run|check|coverage)."""

from __future__ import annotations

import argparse
import collections
import json
import re
import subprocess
import time
from pathlib import Path

from .config import resolve_path, settings


def _counts(doc: dict) -> dict:
    open_flags = [f for f in doc.get("flags", []) if not f.get("resolved")]
    return {s: sum(1 for f in open_flags if f["severity"] == s) for s in ("block", "review", "info")}


def _line(doc: dict) -> str:
    rows = sum(len(g["questions"]) for s in doc["sections"] for g in s["groups"])
    keys = sum(1 for s in doc["sections"] for g in s["groups"] for q in g["questions"] if q.get("answer_key"))
    c = _counts(doc)
    return (f"{doc['test']['title']}: {len(doc['sections'])} sections, {rows} question rows, {keys} keys, "
            f"flags block={c['block']} review={c['review']} info={c['info']}")




def cmd_run(args: argparse.Namespace) -> int:
    from .extract import extract
    from .plan import classify, summary, write_plan

    root = settings().output_root
    started = time.time()
    plan = classify(Path(args.pdf), root, None, workers=args.workers)
    plan_path = write_plan(plan, root)
    print(summary(plan))
    wanted = {int(n) for n in args.tests.split(",")} if args.tests else None
    results = []
    for test in plan["tests"]:
        if wanted and test["test_no"] not in wanted:
            continue
        for skill in args.skills.split(","):
            try:
                out = extract(plan_path, test["test_no"], skill, root)
                doc = json.loads(out.read_text(encoding="utf-8"))
                print(" ", _line(doc))
                results.append({"test": test["test_no"], "skill": skill, "file": str(out), "flags": _counts(doc)})
            except Exception as error:  # noqa: BLE001 (one broken test must not stop the others)
                print(f"  Test {test['test_no']} {skill}: FAILED — {type(error).__name__}: {error}")
                results.append({"test": test["test_no"], "skill": skill, "error": str(error)})
    summary_path = root / plan["book"] / "summary.json"
    summary_path.write_text(json.dumps({"book": plan["book"], "seconds": round(time.time() - started, 1),
                                        "results": results}, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nDone in {time.time() - started:.0f} s → {summary_path}")
    return 0 if all("error" not in r for r in results) else 1


def cmd_check(args: argparse.Namespace) -> int:
    from .extract import recheck

    path = Path(args.test_json)
    doc = recheck(json.loads(path.read_text(encoding="utf-8")))
    print(_line(doc))
    for f in doc["flags"]:
        if not f.get("resolved") and f["severity"] != "info":
            print(f"  {f['severity']:6} {f['kind']:20} {f['where']:16} {f['detail']}")
    if args.write:
        path.write_text(json.dumps(doc, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"→ {path}")
    return 1 if _counts(doc)["block"] else 0


def _texts(doc: dict):
    for s in doc["sections"]:
        yield s.get("title"); yield s.get("instruction"); yield s.get("content")
        for g in s["groups"]:
            yield g.get("instruction"); yield g.get("content")
            for o in g.get("options") or []:
                yield o["text"]
            for q in g["questions"]:
                yield q["content"]
                for o in q.get("options") or []:
                    yield o["text"]


def _tokens(text: str | None) -> list[str]:
    text = re.sub(r"\{\{gap(?::\d+)?\}\}|\*\*Questions?[^*]*\*\*", " ", text or "")
    return [t for t in re.findall(r"[a-z]+", text.lower().replace("’", "'")) if len(t) >= 3]


def cmd_coverage(args: argparse.Namespace) -> int:
    """For a born-digital book: every word of each source page should appear in test.json (missing words),
    and passages should follow the PDF's reading order (share of 4-word sequences found)."""
    path = Path(args.test_json)
    doc = json.loads(path.read_text(encoding="utf-8"))
    root = settings().output_root
    pdf = resolve_path(doc["source"]["pdf"], root)
    have_seq = [t for x in _texts(doc) for t in _tokens(x)]
    have = collections.Counter(have_seq)
    grams = {tuple(have_seq[i:i + 4]) for i in range(len(have_seq) - 3)}
    ignore = {"listening", "reading", "test", "questions", "question", "passage", "audio"}
    print(_line(doc))
    for page in doc["source"]["pages"]:
        text = subprocess.run(["pdftotext", "-f", str(page), "-l", str(page), str(pdf), "-"],
                              capture_output=True, text=True, check=True).stdout
        words = _tokens(text)
        missing = sorted({w for w in words if have[w] == 0 and w not in ignore})
        page_grams = [tuple(words[i:i + 4]) for i in range(len(words) - 3)]
        order = sum(g in grams for g in page_grams) / len(page_grams) if page_grams else 1.0
        print(f"  page {page:3}: words {len(words):4}, missing {len(missing):2} {missing[:8]}, 4-gram order {order:.0%}")
    return 0
