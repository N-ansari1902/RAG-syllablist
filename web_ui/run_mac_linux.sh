#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
uv run python -m uvicorn web_ui.backend.main:app --host 127.0.0.1 --port 8000
