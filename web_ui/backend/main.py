from __future__ import annotations

import importlib
import json
import re
import sys
import threading
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

ROOT_DIR = Path(__file__).resolve().parents[2]
FRONTEND_DIR = ROOT_DIR / "web_ui" / "frontend"
MANIFEST_FILE = ROOT_DIR / "data" / "video_manifest.json"

# Load the existing project secrets without changing the original RAG files.
load_dotenv(ROOT_DIR / ".env")
SRC_DIR = ROOT_DIR / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

app = FastAPI(title="Syllablist Web UI", version="1.0.0")
app.mount("/assets", StaticFiles(directory=FRONTEND_DIR / "assets"), name="assets")

_rag_module: Any | None = None
_rag_error: str | None = None
_rag_lock = threading.Lock()


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4000)
    history: list[dict[str, str]] = Field(default_factory=list, max_length=20)


def get_rag_module():
    """Import the existing CLI module once; its RAG functions are reused as-is."""
    global _rag_module, _rag_error
    if _rag_module is not None:
        return _rag_module
    with _rag_lock:
        if _rag_module is not None:
            return _rag_module
        if _rag_error:
            raise RuntimeError(_rag_error)
        try:
            _rag_module = importlib.import_module("playlist_rag.chat")
            return _rag_module
        except Exception as exc:  # surface a useful setup error in the UI
            _rag_error = f"Could not initialize the existing RAG project: {exc}"
            raise RuntimeError(_rag_error) from exc


def sse(payload: dict[str, Any]) -> str:
    return f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"


def format_timestamp(seconds: int) -> str:
    seconds = max(0, int(seconds))
    hours, remainder = divmod(seconds, 3600)
    minutes, secs = divmod(remainder, 60)
    if hours:
        return f"{hours:02d}:{minutes:02d}:{secs:02d}"
    return f"{minutes:02d}:{secs:02d}"


def video_id_from_url(url: str) -> str:
    if not url:
        return ""
    parsed = urlparse(url)
    if parsed.hostname in {"youtu.be", "www.youtu.be"}:
        return parsed.path.strip("/").split("/")[0]
    if parsed.hostname and "youtube.com" in parsed.hostname:
        if parsed.path == "/watch":
            return parse_qs(parsed.query).get("v", [""])[0]
        match = re.match(r"/(?:embed|shorts)/([^/?]+)", parsed.path)
        if match:
            return match.group(1)
    return ""


def make_source(result: Any) -> dict[str, Any]:
    payload = result.payload or {}
    video_url = str(payload.get("video_url") or "")
    offset_seconds = int(payload.get("offset_seconds") or 0)
    start_seconds = int(payload.get("start_sec") or 0)
    timestamp_seconds = max(0, offset_seconds + start_seconds)
    excerpt = str(payload.get("text") or "").strip()
    # The original timestamp rule is preserved: playlist offset + chunk start.
    return {
        "chunkId": str(payload.get("chunk_id") or ""),
        "videoId": str(payload.get("video_id") or video_id_from_url(video_url)),
        "title": str(payload.get("video_title") or "Course video"),
        "playlist": str(payload.get("playlist_name") or "AI Engineering Course"),
        "playlistPosition": payload.get("playlist_position"),
        "videoUrl": video_url,
        "timestampSeconds": timestamp_seconds,
        "timestamp": format_timestamp(timestamp_seconds),
        "excerpt": excerpt[:520],
        "score": float(getattr(result, "score", 0.0) or 0.0),
    }


@app.get("/", include_in_schema=False)
def index():
    return FileResponse(FRONTEND_DIR / "index.html")


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "Syllablist Web UI",
        "rag_initialized": _rag_module is not None,
        "rag_error": _rag_error,
        "project_root_found": (ROOT_DIR / "pyproject.toml").exists(),
        "env_file_found": (ROOT_DIR / ".env").exists(),
    }


@app.get("/api/videos")
def videos():
    if not MANIFEST_FILE.exists():
        return {"videos": [], "warning": "data/video_manifest.json was not found."}
    try:
        manifest = json.loads(MANIFEST_FILE.read_text(encoding="utf-8"))
    except Exception as exc:
        return {"videos": [], "warning": f"Could not read video manifest: {exc}"}

    items = []
    for item in manifest:
        url = str(item.get("video_url") or "")
        items.append({
            "videoId": str(item.get("video_id") or video_id_from_url(url)),
            "title": str(item.get("video_title") or "Untitled video"),
            "playlist": str(item.get("playlist_name") or "AI Engineering Course"),
            "playlistPosition": item.get("playlist_position"),
            "videoUrl": url,
        })
    return {"videos": items}


@app.post("/api/chat")
def chat(request: ChatRequest):
    question = request.question.strip()
    if not question:
        return StreamingResponse(iter([sse({"type": "error", "message": "Please enter a question."})]), media_type="text/event-stream")

    # Keep only valid conversational roles and a modest amount of session context.
    safe_history = []
    for item in request.history[-16:]:
        role = item.get("role")
        content = item.get("content", "")
        if role in {"user", "assistant"} and isinstance(content, str) and content.strip():
            safe_history.append({"role": role, "content": content[:12000]})

    def event_stream():
        try:
            rag = get_rag_module()
            results = rag.search(question, top_k=5)
            context, _ = rag.build_context(results)
            sources = [make_source(result) for result in results]
            yield sse({"type": "sources", "sources": sources})

            if not results:
                fallback = "I couldn't find anything relevant in the course videos. Try asking with a different phrase or a more specific topic."
                yield sse({"type": "token", "text": fallback})
                yield sse({"type": "done"})
                return

            messages = [{"role": "system", "content": rag.SYSTEM_PROMPT}]
            messages.extend(safe_history)
            messages.append({
                "role": "user",
                "content": (
                    f"Context from course videos:\n\n{context}\n\n"
                    f"Question: {question}"
                ),
            })

            stream = rag.groq_client.chat.completions.create(
                model=rag.groq_model,
                messages=messages,
                temperature=0.2,
                stream=True,
            )
            for chunk in stream:
                try:
                    token = chunk.choices[0].delta.content
                except (AttributeError, IndexError, TypeError):
                    token = None
                if token:
                    yield sse({"type": "token", "text": token})
            yield sse({"type": "done"})
        except Exception as exc:
            # Keep keys out of responses; actual exception is useful in local logs.
            print(f"[Syllablist UI] Chat request failed: {exc}", flush=True)
            yield sse({
                "type": "error",
                "message": "The RAG assistant could not complete this request. Check the backend terminal for details and verify your .env credentials and Qdrant collection.",
            })

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
