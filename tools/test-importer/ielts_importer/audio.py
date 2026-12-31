"""Cuts one Listening test recording into its 4 parts.

The recordings pause for about half a minute after each part ("you now have half a minute to check your
answers"), but there are similar pauses inside parts too, so the tool only *proposes* the cuts (see
propose_cuts). The teacher confirms them by listening
to the first seconds of each part in the review app (or moves them), then the parts are cut losslessly.
"""

from __future__ import annotations

import itertools
import math
import re
import subprocess
from dataclasses import asdict, dataclass
from pathlib import Path

SILENCE = re.compile(r"silence_end: ([\d.]+) \| silence_duration: ([\d.]+)")


@dataclass
class Pause:
    start: float
    end: float
    seconds: float


def duration(path: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def pauses(path: Path, noise_db: int = -40, min_seconds: float = 1.5) -> list[Pause]:
    proc = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af",
                           f"silencedetect=noise={noise_db}dB:d={min_seconds}", "-f", "null", "-"],
                          capture_output=True, text=True, check=True)
    found = []
    for m in SILENCE.finditer(proc.stderr):
        end, secs = float(m.group(1)), float(m.group(2))
        found.append(Pause(round(end - secs, 2), round(end, 2), round(secs, 2)))
    return found


def propose_cuts(total: float, found: list[Pause]) -> dict:
    """Picks the 3 part ends. Each part ends with a ~30 s "check your answers" pause, then a short
    announcement ("Part 2. You will hear…", 5–30 s) and another pause to read the questions. So a long
    pause followed closely by another pause is a likely part end; even part lengths break ties."""
    long_ = [p for p in found if p.seconds >= 20 and total * 0.05 < p.end < total * 0.97]

    def paired(p: Pause) -> bool:
        return any(q.seconds >= 8 and 5 <= q.start - p.end <= 30 for q in found)

    best, best_score = None, -math.inf
    for triple in itertools.combinations(long_, 3):
        bounds = [0.0, *(p.end for p in triple), total]
        shares = [(b - a) / total for a, b in zip(bounds, bounds[1:])]
        evenness = sum((s - 0.25) ** 2 for s in shares)
        score = sum(3.0 * paired(p) + 0.02 * p.seconds for p in triple) - 60 * evenness
        if score > best_score:
            best, best_score = triple, score
    if best is None:
        return {"cuts": [round(total * f, 1) for f in (0.25, 0.5, 0.75)], "confident": False, "candidates": []}
    cuts = [round(max(p.start, p.end - 1.0), 1) for p in best]
    all_paired = [p for p in long_ if paired(p)]
    confident = len(all_paired) == 3 and all(p in best for p in all_paired)
    return {"cuts": cuts, "confident": confident, "candidates": [dict(asdict(p), paired=paired(p)) for p in long_]}


def analyse(path: Path) -> dict:
    total = duration(path)
    proposal = propose_cuts(total, [p for p in pauses(path, min_seconds=4)])
    return {"file": str(path), "duration": round(total, 1), **proposal, "confirmed": False}


def cut(path: Path, cuts: list[float], out_dir: Path, stem: str) -> list[Path]:
    """Writes <stem>-part1..4 with the source codec (no re-encoding, so no quality loss)."""
    out_dir.mkdir(parents=True, exist_ok=True)
    bounds = [0.0, *sorted(cuts), None]
    outputs = []
    for i, (start, end) in enumerate(zip(bounds, bounds[1:]), start=1):
        out = out_dir / f"{stem}-part{i}{path.suffix.lower()}"
        cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(path), "-ss", f"{start:.2f}"]
        if end is not None:
            cmd += ["-to", f"{end:.2f}"]
        cmd += ["-c", "copy", "-map_metadata", "-1", str(out)]
        subprocess.run(cmd, check=True)
        outputs.append(out)
    return outputs
