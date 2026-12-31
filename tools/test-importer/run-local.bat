@echo off
rem Developer path without Docker: needs Python 3.10-3.12, poppler, tesseract and ffmpeg on PATH (see README).
cd /d "%~dp0"
python -m ielts_importer serve --open
pause
