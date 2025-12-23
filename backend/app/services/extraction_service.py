from __future__ import annotations

import base64
from io import BytesIO

from pypdf import PdfReader


class ExtractionService:
    """Temporary extraction service stub to be replaced later."""

    def extract_text_stub(self, base64_blob: str, mime_type: str) -> str:
        return self._decode_to_text_stub(base64_blob, mime_type)

    def _decode_to_text_stub(self, base64_blob: str, mime_type: str) -> str:
        try:
            data = base64.b64decode(base64_blob)
        except Exception as exc:  # noqa: BLE001
            raise ValueError("Could not decode uploaded document.") from exc

        if "pdf" in mime_type:
            reader = PdfReader(BytesIO(data))
            pages = [page.extract_text() or "" for page in reader.pages]
            text = "\n".join(pages)
            if text.strip():
                return text

        try:
            text = data.decode("utf-8")
            if text.strip():
                return text
        except UnicodeDecodeError:
            raise ValueError("Unsupported file encoding for extraction.")

        raise ValueError("Document appears to be empty.")
