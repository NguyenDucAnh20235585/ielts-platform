"""Command line: python -m ielts_importer <command> … (the PowerShell wrapper calls this in Docker)."""

from __future__ import annotations

import argparse
from pathlib import Path

from .config import settings


def cmd_plan(args: argparse.Namespace) -> int:
    from .plan import classify, summary, write_plan

    cfg = settings()
    plan = classify(Path(args.pdf), cfg.output_root, Path(args.audio) if args.audio else None, workers=args.workers)
    path = write_plan(plan, cfg.output_root)
    print(summary(plan))
    print(f"\nPlan written to {path}\nCheck it (page numbers, audio files), edit by hand if needed, then run extract.")
    return 0


def cmd_extract(args: argparse.Namespace) -> int:
    import json

    from .extract import extract

    cfg = settings()
    out = extract(Path(args.plan), args.test, args.skill, cfg.output_root)
    doc = json.loads(out.read_text(encoding="utf-8"))
    flags = doc["metrics"]["flags"]
    questions = sum(len(g["questions"]) for s in doc["sections"] for g in s["groups"])
    print(f"{doc['test']['title']}: {len(doc['sections'])} sections, {questions} question rows, "
          f"flags block={flags['block']} review={flags['review']} ({doc['metrics']['seconds']} s)\n→ {out}")
    return 0


def cmd_serve(args: argparse.Namespace) -> int:
    import threading
    import webbrowser

    import uvicorn

    url = f"http://{args.host}:{args.port}/"
    print(f"Mở trình duyệt tại {url}  (đóng cửa sổ này để tắt)")
    if args.open:
        threading.Timer(1.5, lambda: webbrowser.open(url)).start()
    uvicorn.run("ielts_importer.web.server:app", host=args.host, port=args.port, log_level="warning")
    return 0


def cmd_audio(args: argparse.Namespace) -> int:
    from .audio import analyse

    result = analyse(Path(args.file))
    print(f"{Path(args.file).name}: {result['duration']} s, proposed part starts {result['cuts']} "
          f"({'confident' if result['confident'] else 'check by listening'})")
    return 0


def cmd_cut_audio(args: argparse.Namespace) -> int:
    """Developer shortcut for what the review app does: propose cuts, cut, mark them confirmed."""
    import json

    from .audio import analyse, cut
    from .config import resolve_path, stored_path

    cfg = settings()
    path = cfg.output_root / args.book / f"t{args.test}-listening" / "test.json"
    plan = json.loads((cfg.output_root / args.book / f"{args.book}.plan.json").read_text(encoding="utf-8"))
    entry = next(t for t in plan["tests"] if t["test_no"] == args.test)
    source = resolve_path(entry["listening"]["audio"], cfg.output_root)
    doc = json.loads(path.read_text(encoding="utf-8"))
    result = dict(analyse(source), file=stored_path(source, cfg.output_root))
    if not result["confident"] and not args.force:
        print(f"Not confident ({result['cuts']}); check by ear in the app, or pass --force")
        return 1
    parts = [stored_path(p, cfg.output_root) for p in cut(source, result["cuts"], path.parent / "audio", f"t{args.test}")]
    result.update(confirmed=True, parts=parts, confirmed_by="cli (paired-pause rule)")
    doc["audio"] = result
    for section, part in zip(doc["sections"], parts):
        section["audio_file"] = part
    path.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Test {args.test}: cuts {result['cuts']} → {len(parts)} parts")
    return 0


def cmd_export(args: argparse.Namespace) -> int:
    from .export import ExportRefused, export_test

    try:
        target = export_test(settings().output_root, args.book, args.test, args.skill)
    except ExportRefused as error:
        print(f"Refused: {error}")
        return 1
    print(f"Exported → {target}")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="ielts_importer", description="IELTS PDF → draft test importer")
    sub = parser.add_subparsers(dest="command", required=True)

    p = sub.add_parser("plan", help="classify pages and write <book>.plan.json")
    p.add_argument("pdf")
    p.add_argument("--audio", help="folder with the test audio files (default: the PDF's folder)")
    p.add_argument("--workers", type=int, default=4)
    p.set_defaults(func=cmd_plan)

    e = sub.add_parser("extract", help="scan one test (reading or listening) into test.json")
    e.add_argument("plan")
    e.add_argument("--test", type=int, required=True)
    e.add_argument("--skill", choices=["reading", "listening"], required=True)
    e.set_defaults(func=cmd_extract)

    s = sub.add_parser("serve", help="start the review app (http://127.0.0.1:8765)")
    s.add_argument("--host", default="127.0.0.1")
    s.add_argument("--port", type=int, default=8765)
    s.add_argument("--open", action="store_true", help="open the browser")
    s.set_defaults(func=cmd_serve)

    a = sub.add_parser("audio", help="propose where to cut one Listening recording into 4 parts")
    a.add_argument("file")
    a.set_defaults(func=cmd_audio)

    c = sub.add_parser("cut-audio", help="cut a Listening test's recording into 4 parts (confident cuts only)")
    c.add_argument("book")
    c.add_argument("--test", type=int, required=True)
    c.add_argument("--force", action="store_true")
    c.set_defaults(func=cmd_cut_audio)

    x = sub.add_parser("export", help="export a reviewed test to _ready/ with R2 object keys")
    x.add_argument("book")
    x.add_argument("--test", type=int, required=True)
    x.add_argument("--skill", choices=["reading", "listening"], required=True)
    x.set_defaults(func=cmd_export)

    from . import batch

    r = sub.add_parser("run", help="page map + every test of a book, in one go")
    r.add_argument("pdf")
    r.add_argument("--tests", help="only these test numbers, e.g. 1,2")
    r.add_argument("--skills", default="reading,listening")
    r.add_argument("--workers", type=int, default=4)
    r.set_defaults(func=batch.cmd_run)

    k = sub.add_parser("check", help="re-run the rule checks on an edited test.json")
    k.add_argument("test_json")
    k.add_argument("--write", action="store_true", help="save the updated flags")
    k.set_defaults(func=batch.cmd_check)

    v = sub.add_parser("coverage", help="compare a test.json with the PDF text layer (born-digital books)")
    v.add_argument("test_json")
    v.set_defaults(func=batch.cmd_coverage)

    args = parser.parse_args(argv)
    return args.func(args)
