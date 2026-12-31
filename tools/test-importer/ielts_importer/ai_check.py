"""Optional second look by a small local AI (Ollama). It only *suggests*: every finding becomes a review
flag the teacher accepts or ignores; nothing is changed automatically. If Ollama is not installed, or the
machine has too little memory, the app simply hides the button."""

from __future__ import annotations

import ctypes
import json
import os
import sys
import urllib.error
import urllib.request

# Smallest model that fits comfortably next to the OCR tools, by total memory of the machine (GB).
TIERS = [(20, "qwen2.5:7b"), (12, "qwen2.5:3b"), (6, "qwen2.5:1.5b")]

PROMPT = """You check one group of IELTS questions that OCR read from a scanned book. Report only real
problems: OCR spelling mistakes (e.g. "rn" read for "m", missing letters), a broken sentence, an answer
key that does not fit the gap or breaks the word limit, an option list that looks incomplete.
Do not rewrite style. Answer with JSON: {"issues": [{"number": <question number>, "field":
"content"|"answer_key"|"options"|"instruction", "problem": "<short>", "suggestion": "<corrected text>"}]}.
Answer {"issues": []} when everything looks right.

GROUP:
"""


def total_ram_gb() -> float:
    try:
        if sys.platform == "win32":
            class Status(ctypes.Structure):
                _fields_ = [("dwLength", ctypes.c_ulong), ("dwMemoryLoad", ctypes.c_ulong),
                            ("ullTotalPhys", ctypes.c_ulonglong), ("ullAvailPhys", ctypes.c_ulonglong),
                            ("ullTotalPageFile", ctypes.c_ulonglong), ("ullAvailPageFile", ctypes.c_ulonglong),
                            ("ullTotalVirtual", ctypes.c_ulonglong), ("ullAvailVirtual", ctypes.c_ulonglong),
                            ("ullAvailExtendedVirtual", ctypes.c_ulonglong)]
            status = Status()
            status.dwLength = ctypes.sizeof(Status)
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status))  # type: ignore[attr-defined]
            return status.ullTotalPhys / 2**30
        return os.sysconf("SC_PAGE_SIZE") * os.sysconf("SC_PHYS_PAGES") / 2**30
    except (OSError, ValueError, AttributeError):
        return 0.0


def _get(url: str, timeout: float = 2.0) -> dict:
    with urllib.request.urlopen(url, timeout=timeout) as response:  # noqa: S310 (local Ollama URL from settings)
        return json.loads(response.read().decode("utf-8"))


def status(base_url: str, configured_model: str) -> dict:
    """What the app shows next to the "AI kiểm tra" button."""
    ram = round(total_ram_gb(), 1)
    recommended = next((m for gb, m in TIERS if ram >= gb), None)
    if not base_url:
        return {"available": False, "reason": "off", "ram_gb": ram, "recommended": recommended}
    try:
        installed = [m["name"] for m in _get(f"{base_url}/api/tags").get("models", [])]
    except (urllib.error.URLError, OSError, ValueError):
        return {"available": False, "reason": "no_ollama", "ram_gb": ram, "recommended": recommended}
    usable = [m for gb, m in TIERS if ram >= gb]
    model = configured_model or next((m for m in usable if m in installed), None)
    if not model:
        return {"available": False, "reason": "no_model", "ram_gb": ram, "recommended": recommended, "installed": installed}
    return {"available": True, "model": model, "ram_gb": ram, "recommended": recommended, "installed": installed}


def _ask(base_url: str, model: str, group: dict) -> list[dict]:
    payload = {
        "model": model, "prompt": PROMPT + json.dumps(group, ensure_ascii=False, indent=1),
        "format": "json", "stream": False, "options": {"temperature": 0, "num_ctx": 4096},
    }
    request = urllib.request.Request(f"{base_url}/api/generate", data=json.dumps(payload).encode("utf-8"),
                                     headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=300) as response:  # noqa: S310
        answer = json.loads(response.read().decode("utf-8")).get("response", "{}")
    try:
        issues = json.loads(answer).get("issues", [])
    except (ValueError, AttributeError):
        return []
    return [i for i in issues if isinstance(i, dict) and i.get("problem")]


def check(doc: dict, base_url: str, model: str, progress=None) -> list[dict]:
    """Returns new review flags (kind "ai_suggestion"); the caller merges them into doc["flags"]."""
    groups = [g for s in doc["sections"] for g in s["groups"]]
    flags = []
    for i, group in enumerate(groups, 1):
        brief = {
            "instruction": group.get("instruction"), "rules": group.get("rules"),
            "content": group.get("content"), "options": group.get("options"),
            "questions": [{"number": q["number"], "content": q["content"], "options": q.get("options"),
                           "answer_key": (q.get("answer_key") or {}).get("correct_answer")} for q in group["questions"]],
        }
        numbers = {q["number"] for q in group["questions"]}
        for issue in _ask(base_url, model, brief):
            number = issue.get("number") if issue.get("number") in numbers else min(numbers)
            field = issue.get("field") if issue.get("field") in ("content", "answer_key", "options", "instruction") else "content"
            suggestion = f" → {issue['suggestion']}" if issue.get("suggestion") else ""
            flags.append({"severity": "review", "kind": "ai_suggestion", "where": f"q{number}.{field}",
                          "detail": f"AI ({model}): {issue['problem']}{suggestion}", "page": None, "bbox": None,
                          "resolved": False})
        if progress:
            progress(i, len(groups))
    return flags
