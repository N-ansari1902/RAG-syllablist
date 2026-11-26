# Syllablist — Custom Web UI (Add-on)

This is a separate web interface for the existing Syllablist RAG project. It reuses the existing `src/playlist_rag/chat.py` functions and does **not** edit `chat.py`, `search.py`, indexing scripts, transcripts, chunks, evaluation code, `pyproject.toml`, or `uv.lock`.

## Why this stack

- **FastAPI** serves the website and exposes a small chat endpoint.
- **HTML, CSS and vanilla JavaScript** provide a fully custom three-column interface. No Node.js, React build step, or Streamlit renderer is required.
- The existing Sentence Transformer, Qdrant Cloud collection, Groq model, prompt, retrieval function and context builder are reused.
- The video panel embeds the relevant YouTube video at `offset_seconds + start_sec`, matching the timestamp rule in the existing project.

## Prerequisites

1. Python 3.11+ and `uv` installed.
2. The original Syllablist repository cloned locally.
3. The original project environment and dependencies installed (`uv sync`).
4. A valid `.env` file in the repository root with `QDRANT_URL`, `QDRANT_API_KEY`, and `GROQ_API_KEY`.
5. The Qdrant `syllablist` collection already indexed.

The frontend can be opened without loading the embedding model; the RAG model and clients initialize when the first chat request is made. The first question can take longer while Sentence Transformers loads its model into memory.

## Add this folder

Extract/copy the `web_ui` folder from this package into the root of your existing repository, beside `pyproject.toml`.

Your layout should include:

```text
RAG-syllablist/
├── data/
├── src/playlist_rag/chat.py
├── pyproject.toml
├── .env
└── web_ui/
    ├── README.md
    ├── backend/
    │   ├── __init__.py
    │   ├── main.py
    │   └── requirements.txt
    └── frontend/
        ├── index.html
        └── assets/
            ├── app.css
            └── app.js
```

## Install and run

Open a terminal in the **repository root** (the folder containing `pyproject.toml`), then run:

```bash
uv sync
uv pip install -r web_ui/backend/requirements.txt
uv run python -m uvicorn web_ui.backend.main:app --host 127.0.0.1 --port 8000
```

Open **http://127.0.0.1:8000** in your browser.

Keep the terminal running while using the website. Press `Ctrl+C` in the terminal to stop it.

## Features

- Custom desktop-first three-column layout inspired by the supplied design.
- Responsive layout for narrower screens.
- Streaming answers from the existing Groq chat model.
- Conversation list and conversation history saved in browser `localStorage`.
- Light and dark themes with a header toggle; the selected theme is remembered in browser `localStorage`.
- Subtle motion for theme changes, messages, navigation, source cards, and player transitions. Animations respect the operating system reduced-motion preference.
- Source cards with video title, timestamp, transcript excerpt, and relevance score available in the backend source payload.
- Embedded YouTube player. Selecting a source opens that video at its timestamp.
- Course library populated from `data/video_manifest.json`.
- Saved timestamp bookmarks stored in the current browser.
- No API key is sent to the browser. Credentials remain in the root `.env` file and are read by the Python backend.

## Troubleshooting

### Website opens, but chat says it cannot reach the backend

Make sure the Uvicorn terminal is still running and that you opened `http://127.0.0.1:8000`, not a separately opened `index.html` file.

### First question takes time

The first chat request imports the existing `chat.py`, which initializes Qdrant, loads the Sentence Transformer model, and initializes Groq. Later questions reuse those objects in the running backend process.

### RAG initialization error

Verify the root `.env` contains all three values, and that the original project's Python dependencies are installed. Confirm that the Qdrant collection `syllablist` exists and is populated. Do not run `qdrant_setup.py` just to fix the UI: the README says it deletes and recreates the collection.

### Video player does not embed a video

Some YouTube videos disallow embedding or have region/age restrictions. Use **Open on YouTube** in the player as a fallback.

## Security and deployment notes

- The server binds to `127.0.0.1` by default, so it is intended for local use.
- Never commit `.env` or API keys. Verify the root `.gitignore` excludes `.env` before pushing.
- Before public deployment, add authentication, request limits, and a production process configuration. The current package is a local development add-on, not a hardened public service.
- The original CLI remains available and unchanged.
