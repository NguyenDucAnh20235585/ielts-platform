"""The review app's API on the sample book (no browser)."""

import importlib
import time

from fastapi.testclient import TestClient


def client_for(out, monkeypatch):
    monkeypatch.setenv("IMPORTER_OUTPUT", str(out))
    monkeypatch.setenv("IMPORTER_OLLAMA_URL", "")
    import ielts_importer.web.server as server
    return TestClient(importlib.reload(server).app)


def wait(client, job):
    for _ in range(120):
        state = client.get(f"/api/jobs/{job['id']}").json()
        if state["status"] != "running":
            return state
        time.sleep(0.25)
    raise AssertionError("job did not finish")


def test_review_flow(sample, monkeypatch):
    c = client_for(sample["out"], monkeypatch)
    assert c.get("/").status_code == 200
    assert c.get("/api/config").json()["ai"]["available"] is False
    books = c.get("/api/books").json()
    assert books[0]["book"] == "sample-book" and books[0]["tests"][0]["reading"]["scanned"]

    state = wait(c, c.post("/api/books/sample-book/tests/1/listening/scan").json())
    assert state["status"] == "done", state["error"]
    assert c.get("/api/books/sample-book/page/2.png").headers["content-type"] == "image/png"

    doc = c.get("/api/books/sample-book/tests/1/listening").json()
    doc["sections"][0]["groups"][0]["questions"][3]["answer_key"] = None
    checked = c.post("/api/books/sample-book/tests/1/listening/recheck", json=doc).json()
    assert checked["metrics"]["flags"]["block"] >= 1
    assert c.put("/api/books/sample-book/tests/1/listening", json=checked).json()["ok"]
    refused = c.post("/api/books/sample-book/tests/1/listening/export")
    assert refused.status_code == 400 and "lỗi chặn" in refused.json()["detail"]


def test_rejects_bad_names(sample, monkeypatch):
    c = client_for(sample["out"], monkeypatch)
    assert c.get("/api/books/..%2F..%2Fetc/plan").status_code in (400, 404)
    assert c.post("/api/books/sample-book/tests/1/writing/scan").status_code == 400


def test_upload_stores_paths_relative_to_the_output_folder(sample, tmp_path, monkeypatch):
    out = tmp_path / "out"
    c = client_for(out, monkeypatch)
    with open(sample["pdf"], "rb") as pdf:
        job = c.post("/api/books", files={"pdf": ("sample-book.pdf", pdf, "application/pdf")}).json()
    state = wait(c, job)
    assert state["status"] == "done", state["error"]
    plan = c.get("/api/books/sample-book/plan").json()
    assert plan["pdf"] == "_inbox/sample-book/sample-book.pdf"
    assert c.get("/api/books/sample-book/page/9.png").status_code == 200
