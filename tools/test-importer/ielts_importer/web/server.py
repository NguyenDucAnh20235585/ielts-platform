"""The teacher's app: upload a book, check the page map, scan a test, review and fix it, export it.

Runs on the teacher's own computer (http://127.0.0.1:8765). Long steps run as background jobs that the
page polls. All files stay under the output folder (outside the repo)."""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import threading
import time
import traceback
import uuid
from pathlib import Path

from fastapi import Body, FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from .. import __version__
from .. import ai_check, audio
from .. import pdf as pdfmod
from ..config import resolve_path, settings, stored_path
from ..extract import extract, recheck

STATIC = Path(__file__).parent / "static"
SKILLS = ("reading", "listening")
SAFE = re.compile(r"[^A-Za-z0-9._ -]+")

app = FastAPI(title="IELTS importer", version=__version__, docs_url=None, redoc_url=None)
cfg = settings()
ROOT = cfg.output_root
JOBS: dict[str, dict] = {}
LOCK = threading.Lock()


# ---------- helpers ----------

def _write_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(f".{os.getpid()}.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, path)


def _read_json(path: Path) -> dict:
    if not path.is_file():
        raise HTTPException(404, f"Không tìm thấy {path.name}")
    return json.loads(path.read_text(encoding="utf-8"))


def _book_dir(book: str) -> Path:
    if not re.fullmatch(r"[A-Za-z0-9._-]+", book):
        raise HTTPException(400, "Tên sách không hợp lệ")
    return ROOT / book


def _plan_path(book: str) -> Path:
    return _book_dir(book) / f"{book}.plan.json"


def _skill(skill: str) -> str:
    if skill not in SKILLS:
        raise HTTPException(400, "skill phải là reading hoặc listening")
    return skill


def _test_dir(book: str, test_no: int, skill: str) -> Path:
    return _book_dir(book) / f"t{test_no}-{_skill(skill)}"


def _job(kind: str, label: str, run) -> dict:
    """Starts run(job) in a thread; the page polls /api/jobs/<id>."""
    job = {"id": uuid.uuid4().hex[:10], "kind": kind, "label": label, "status": "running", "progress": 0.0,
           "message": "", "result": None, "error": None, "started": time.time()}
    with LOCK:
        JOBS[job["id"]] = job

    def target() -> None:
        try:
            job["result"] = run(job)
            job["status"] = "done"
            job["progress"] = 1.0
        except HTTPException as error:
            job["status"], job["error"] = "error", str(error.detail)
        except Exception as error:  # noqa: BLE001 (shown to the teacher, logged for the developer)
            job["status"], job["error"] = "error", f"{type(error).__name__}: {error}"
            traceback.print_exc()

    threading.Thread(target=target, daemon=True).start()
    return job


def _flag_counts(doc: dict) -> dict:
    counts = {"block": 0, "review": 0, "info": 0}
    for f in doc.get("flags", []):
        if not f.get("resolved") and f["severity"] in counts:
            counts[f["severity"]] += 1
    return counts


def _ready_dir(book: str, test_no: int, skill: str) -> Path:
    return ROOT / "_ready" / f"{book}-t{test_no}-{skill}"


# ---------- library ----------

@app.get("/api/config")
def get_config() -> dict:
    return {"version": __version__, "output_root": str(ROOT), "dev_import": bool(cfg.repo_dir),
            "ai": ai_check.status(cfg.ollama_url, cfg.ollama_model)}


@app.get("/api/books")
def list_books() -> list[dict]:
    books = []
    for plan_file in sorted(ROOT.glob("*/*.plan.json")):
        plan = json.loads(plan_file.read_text(encoding="utf-8"))
        book = plan["book"]
        tests = []
        for t in plan["tests"]:
            row = {"test_no": t["test_no"]}
            for skill in SKILLS:
                f = _test_dir(book, t["test_no"], skill) / "test.json"
                info: dict = {"scanned": f.is_file(), "ready": (_ready_dir(book, t["test_no"], skill) / "test.json").is_file()}
                if f.is_file():
                    doc = json.loads(f.read_text(encoding="utf-8"))
                    info["flags"] = _flag_counts(doc)
                    info["questions"] = sum(len(g["questions"]) for s in doc["sections"] for g in s["groups"])
                row[skill] = info
            row["has_audio"] = bool(t["listening"].get("audio"))
            tests.append(row)
        books.append({"book": book, "pdf": Path(plan["pdf"]).name, "pages": plan["pages"], "tests": tests,
                      "warnings": plan.get("warnings", [])})
    return books


@app.post("/api/books")
async def upload_book(pdf: UploadFile = File(...), audio_files: list[UploadFile] = File(default=[])) -> dict:
    name = SAFE.sub("", Path(pdf.filename or "book.pdf").name) or "book.pdf"
    if not name.lower().endswith(".pdf"):
        raise HTTPException(400, "Hãy chọn một file PDF")
    folder = ROOT / "_inbox" / Path(name).stem.replace(" ", "_")
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / name
    with target.open("wb") as out:
        shutil.copyfileobj(pdf.file, out)
    for upload in audio_files:
        if upload.filename:
            with (folder / SAFE.sub("", Path(upload.filename).name)).open("wb") as out:
                shutil.copyfileobj(upload.file, out)
    return _start_plan(target)


def _start_plan(pdf_path: Path) -> dict:
    from ..plan import classify, write_plan

    def run(job: dict) -> dict:
        def progress(done: int, total: int) -> None:
            job["progress"] = done / total * 0.95
            job["message"] = f"Đang đọc trang {done}/{total}"
        plan = classify(pdf_path, ROOT, None, workers=max(1, min(4, (os.cpu_count() or 2))), progress=progress)
        write_plan(plan, ROOT)
        return {"book": plan["book"]}

    return _job("plan", f"Phân loại trang: {pdf_path.name}", run)


@app.post("/api/books/{book}/replan")
def replan(book: str) -> dict:
    return _start_plan(resolve_path(_read_json(_plan_path(book))["pdf"], ROOT))


@app.get("/api/books/{book}/plan")
def get_plan(book: str) -> dict:
    return _read_json(_plan_path(book))


@app.put("/api/books/{book}/plan")
def put_plan(book: str, plan: dict = Body(...)) -> dict:
    current = _read_json(_plan_path(book))
    if plan.get("book") != book or not isinstance(plan.get("tests"), list):
        raise HTTPException(400, "Bản đồ trang không hợp lệ")
    for t in plan["tests"]:
        for part in (t["listening"].get("parts") or {}).values():
            if not all(isinstance(p, int) and 1 <= p <= current["pages"] for p in part):
                raise HTTPException(400, f"Số trang không hợp lệ ở Test {t['test_no']}")
    plan["edited_by_hand"] = True
    _write_json(_plan_path(book), plan)
    return {"ok": True}


@app.get("/api/books/{book}/page/{page}.png")
def page_image(book: str, page: int, dpi: int = 110) -> FileResponse:
    plan = _read_json(_plan_path(book))
    if not 1 <= page <= plan["pages"] or dpi not in (80, 110, 160):
        raise HTTPException(404, "Không có trang này")
    png = pdfmod.render(resolve_path(plan["pdf"], ROOT), page, dpi, _book_dir(book) / "view" / f"p{dpi}-{page:04d}.png")
    return FileResponse(png, media_type="image/png", headers={"Cache-Control": "max-age=86400"})


# ---------- one test ----------

@app.post("/api/books/{book}/tests/{test_no}/{skill}/scan")
def scan(book: str, test_no: int, skill: str) -> dict:
    _skill(skill)
    plan_file = _plan_path(book)
    plan = _read_json(plan_file)
    entry = next((t for t in plan["tests"] if t["test_no"] == test_no), None)
    if entry is None:
        raise HTTPException(404, "Không có test này trong bản đồ trang")

    def run(job: dict) -> dict:
        job["message"] = "Đang đọc câu hỏi và đáp án"
        out = extract(plan_file, test_no, _skill(skill), ROOT)
        if skill == "listening" and entry["listening"].get("audio"):
            job["message"], job["progress"] = "Đang tìm chỗ cắt audio", 0.7
            doc = json.loads(out.read_text(encoding="utf-8"))
            source = resolve_path(entry["listening"]["audio"], ROOT)
            doc["audio"] = dict(audio.analyse(source), file=stored_path(source, ROOT))
            _write_json(out, doc)
        shutil.copyfile(out, out.with_name("test.ocr.json"))  # the machine's version, kept for comparison
        return {"path": str(out)}

    return _job("scan", f"Quét Test {test_no} {skill}", run)


@app.get("/api/books/{book}/tests/{test_no}/{skill}")
def get_test(book: str, test_no: int, skill: str) -> dict:
    return _read_json(_test_dir(book, test_no, skill) / "test.json")


@app.put("/api/books/{book}/tests/{test_no}/{skill}")
def put_test(book: str, test_no: int, skill: str, doc: dict = Body(...)) -> dict:
    folder = _test_dir(book, test_no, skill)
    if not (folder / "test.json").is_file() or not isinstance(doc.get("sections"), list):
        raise HTTPException(400, "Dữ liệu không hợp lệ")
    doc.setdefault("history", []).append({"saved_at": time.strftime("%Y-%m-%d %H:%M:%S")})
    doc["history"] = doc["history"][-50:]
    _write_json(folder / "test.json", doc)
    return {"ok": True, "flags": _flag_counts(doc)}


@app.post("/api/books/{book}/tests/{test_no}/{skill}/recheck")
def post_recheck(book: str, test_no: int, skill: str, doc: dict = Body(...)) -> dict:
    _skill(skill)
    return recheck(doc)


@app.post("/api/books/{book}/tests/{test_no}/{skill}/ai")
def post_ai(book: str, test_no: int, skill: str) -> dict:
    state = ai_check.status(cfg.ollama_url, cfg.ollama_model)
    if not state["available"]:
        raise HTTPException(400, "AI cục bộ chưa sẵn sàng trên máy này")
    path = _test_dir(book, test_no, skill) / "test.json"

    def run(job: dict) -> dict:
        doc = _read_json(path)

        def progress(done: int, total: int) -> None:
            job["progress"], job["message"] = done / total, f"AI đang xem nhóm {done}/{total}"
        found = ai_check.check(doc, cfg.ollama_url, state["model"], progress)
        doc["flags"] = [f for f in doc["flags"] if f["kind"] != "ai_suggestion"]
        doc["flags"] += [dict(f, id=f"A{i}") for i, f in enumerate(found, 1)]
        _write_json(path, doc)
        return {"suggestions": len(found)}

    return _job("ai", f"AI kiểm tra Test {test_no} {skill}", run)


# ---------- pictures ----------

@app.post("/api/books/{book}/tests/{test_no}/{skill}/crop")
def crop_picture(book: str, test_no: int, skill: str, body: dict = Body(...)) -> dict:
    """Cuts the rectangle the teacher drew on a page into a PNG for a diagram/map/flow-chart group."""
    from PIL import Image

    plan = _read_json(_plan_path(book))
    page, bbox = int(body.get("page", 0)), body.get("bbox") or []
    name = re.sub(r"[^a-z0-9-]", "", str(body.get("name", "picture")).lower()) or "picture"
    if not 1 <= page <= plan["pages"] or len(bbox) != 4 or not all(0 <= float(v) <= 1 for v in bbox):
        raise HTTPException(400, "Vùng cắt không hợp lệ")
    x0, y0, x1, y1 = (float(v) for v in bbox)
    if x1 - x0 < 0.02 or y1 - y0 < 0.02:
        raise HTTPException(400, "Vùng cắt quá nhỏ")
    full = pdfmod.render(resolve_path(plan["pdf"], ROOT), page, 200, _book_dir(book) / "view" / f"p200-{page:04d}.png")
    with Image.open(full) as image:
        w, h = image.size
        piece = image.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))
        target = _test_dir(book, test_no, skill) / "images" / f"{name}.png"
        target.parent.mkdir(parents=True, exist_ok=True)
        piece.save(target, optimize=True)
    return {"file": stored_path(target, ROOT)}


@app.get("/api/file")
def get_file(path: str) -> FileResponse:
    """Serves a picture or audio file from the output folder only."""
    target = resolve_path(path, ROOT).resolve()
    if ROOT.resolve() not in target.parents or target.suffix.lower() not in (".png", ".jpg", ".mp3", ".m4a", ".wav"):
        raise HTTPException(404, "Không tìm thấy file")
    return FileResponse(target)


# ---------- audio ----------

def _audio_doc(book: str, test_no: int) -> tuple[Path, dict]:
    path = _test_dir(book, test_no, "listening") / "test.json"
    doc = _read_json(path)
    if not doc.get("audio"):
        raise HTTPException(404, "Test này chưa có audio")
    return path, doc


@app.get("/api/books/{book}/tests/{test_no}/listening/audio")
def full_audio(book: str, test_no: int) -> FileResponse:
    _, doc = _audio_doc(book, test_no)
    return FileResponse(resolve_path(doc["audio"]["file"], ROOT))


@app.get("/api/books/{book}/tests/{test_no}/listening/part/{part}")
def part_audio(book: str, test_no: int, part: int) -> FileResponse:
    _, doc = _audio_doc(book, test_no)
    files = doc["audio"].get("parts") or []
    if not 1 <= part <= len(files):
        raise HTTPException(404, "Chưa cắt audio")
    return FileResponse(resolve_path(files[part - 1], ROOT))


@app.post("/api/books/{book}/tests/{test_no}/listening/cut")
def cut_audio(book: str, test_no: int, body: dict = Body(...)) -> dict:
    path, doc = _audio_doc(book, test_no)
    cuts = sorted(float(c) for c in body.get("cuts", []))
    total = doc["audio"]["duration"]
    if len(cuts) != 3 or not all(0 < c < total for c in cuts):
        raise HTTPException(400, "Cần đúng 3 điểm cắt nằm trong độ dài audio")
    parts = [stored_path(p, ROOT) for p in audio.cut(resolve_path(doc["audio"]["file"], ROOT), cuts, path.parent / "audio", f"t{test_no}")]
    doc["audio"].update(cuts=cuts, confirmed=True, parts=parts)
    for section, part in zip(doc["sections"], parts):
        section["audio_file"] = part
    _write_json(path, doc)
    return {"ok": True, "parts": len(parts)}


# ---------- export ----------

@app.post("/api/books/{book}/tests/{test_no}/{skill}/export")
def export(book: str, test_no: int, skill: str) -> dict:
    from ..export import ExportRefused, export_test

    _test_dir(book, test_no, skill)  # validates the names
    try:
        target = export_test(ROOT, book, test_no, skill)
    except ExportRefused as error:
        raise HTTPException(400, str(error)) from error
    return {"ok": True, "folder": str(target)}


@app.post("/api/books/{book}/tests/{test_no}/{skill}/import")
def dev_import(book: str, test_no: int, skill: str, body: dict = Body(default={})) -> dict:
    """Developer mode: runs the repo's `npm run content:import` against the LOCAL database."""
    if not cfg.repo_dir:
        raise HTTPException(400, "Chế độ nhà phát triển chưa bật (IMPORTER_REPO_DIR)")
    ready = _ready_dir(book, test_no, skill) / "test.json"
    if not ready.is_file():
        raise HTTPException(400, "Hãy bấm “Xuất bản cuối” trước")
    dry_run = body.get("dry_run", True) is not False

    def run(job: dict) -> dict:
        job["message"] = "Đang chạy npm run content:import"
        npm = "npm.cmd" if os.name == "nt" else "npm"
        env = dict(os.environ, IMPORT_FILE=str(ready), IMPORT_DRY_RUN="1" if dry_run else "0")
        proc = subprocess.run([npm, "run", "content:import"], cwd=cfg.repo_dir, env=env, capture_output=True,
                              text=True, timeout=600, check=False)
        log = re.sub(r"\x1b\[[0-9;]*m", "", proc.stdout + proc.stderr)
        summary = [line for line in log.splitlines() if re.search(r"DRY RUN|IMPORTED|Publish validation|Error", line)]
        if proc.returncode != 0:
            raise RuntimeError("\n".join(summary[-6:]) or log[-1500:])
        return {"summary": summary}

    return _job("import", f"{'Thử nhập' if dry_run else 'Nhập'} Test {test_no} {skill}", run)


# ---------- jobs + static ----------

@app.get("/api/jobs/{job_id}")
def get_job(job_id: str) -> dict:
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(404, "Không tìm thấy tác vụ")
    return job


@app.get("/api/jobs")
def list_jobs() -> list[dict]:
    return sorted(JOBS.values(), key=lambda j: -j["started"])[:20]


@app.exception_handler(FileNotFoundError)
def missing_file(_request, error: FileNotFoundError) -> JSONResponse:
    return JSONResponse({"detail": f"Thiếu file: {Path(str(error.filename or '')).name}"}, status_code=404)


app.mount("/", StaticFiles(directory=STATIC, html=True), name="static")
