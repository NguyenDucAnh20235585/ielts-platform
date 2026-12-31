# The importer and its review app, with every system tool it needs. Built and started by start.bat.
FROM python:3.12-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends poppler-utils tesseract-ocr tesseract-ocr-eng ffmpeg libgl1 libglib2.0-0 \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY ielts_importer ./ielts_importer
# Load the bundled OCR models once at build time, so the first scan does not pay for it.
RUN python -c "from rapidocr_onnxruntime import RapidOCR; RapidOCR()"

ENV IMPORTER_OUTPUT=/work/ocr-output PYTHONUNBUFFERED=1
RUN mkdir -p /work/ocr-output
EXPOSE 8765
# 0.0.0.0 inside the container only; compose.yaml publishes the port on 127.0.0.1 (this computer only).
CMD ["python", "-m", "ielts_importer", "serve", "--host", "0.0.0.0", "--port", "8765"]
