@echo off
setlocal
cd /d "%~dp0\.."
echo Starting Syllablist Web UI from: %CD%
echo.
uv run python -m uvicorn web_ui.backend.main:app --host 127.0.0.1 --port 8000
pause
