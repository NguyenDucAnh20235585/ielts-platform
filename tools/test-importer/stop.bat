@echo off
cd /d "%~dp0"
docker compose down
echo The importer is stopped. Your files are kept in the ocr-output folder.
timeout /t 5
