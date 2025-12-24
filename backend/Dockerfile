FROM python:3.11-slim AS base

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential  \
    poppler-utils \
    tesseract-ocr \
    tesseract-ocr-deu \
    libgl1 \
    && rm -rf /var/lib/apt/lists/*

RUN tesseract --version && tesseract --list-langs | grep "deu" || (echo "Error: Tesseract German language pack (deu) is missing!" && exit 1)

COPY backend/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt

COPY backend/app /app/app
COPY utils /app/utils

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

