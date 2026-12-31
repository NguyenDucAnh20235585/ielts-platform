"""Settings, read from the environment and an optional .env file next to the tool. Everything runs locally."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

TOOL_DIR = Path(__file__).resolve().parent.parent


def load_dotenv(path: Path) -> None:
    """Minimal KEY=VALUE reader (no extra dependency). Existing environment variables win."""
    if not path.is_file():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


@dataclass(frozen=True)
class Settings:
    output_root: Path       # where books, page images and test.json files go (never inside the repo)
    ollama_url: str         # optional local AI check; empty = off
    ollama_model: str       # "" = choose by the machine's memory
    repo_dir: Path | None   # developer mode: the ielts-platform checkout, for "npm run content:import"


def stored_path(path: Path, root: Path) -> str:
    """Paths inside the output folder are stored relative to it, so a book planned on Windows still
    opens in Docker (and after the folder moves)."""
    try:
        return Path(path).resolve().relative_to(root.resolve()).as_posix()
    except ValueError:
        return str(path)


def resolve_path(value: str, root: Path) -> Path:
    path = Path(value)
    return path if path.is_absolute() else root / path


def settings() -> Settings:
    load_dotenv(TOOL_DIR / ".env")
    docker = Path("/work").is_dir()
    default_output = Path("/work/ocr-output") if docker else TOOL_DIR.parents[2] / "ocr-output"
    default_ollama = "http://host.docker.internal:11434" if docker else "http://127.0.0.1:11434"
    repo = os.environ.get("IMPORTER_REPO_DIR", "")
    return Settings(
        output_root=Path(os.environ.get("IMPORTER_OUTPUT", str(default_output))),
        ollama_url=os.environ.get("IMPORTER_OLLAMA_URL", default_ollama).rstrip("/"),
        ollama_model=os.environ.get("IMPORTER_OLLAMA_MODEL", ""),
        repo_dir=Path(repo) if repo else None,
    )
