from __future__ import annotations

"""Helpers to decode base64-encoded documents into text."""

import base64
from io import BytesIO

from pypdf import PdfReader


def decode_base64_to_text(base64_blob: str) -> str:
    """
    Decode a base64 blob into text.

    Attempts PDF text extraction first; falls back to UTF-8 decode.
    Raises ValueError on failure or empty content.
    """

    try:
        data = base64.b64decode(base64_blob)
    except Exception as exc:  # noqa: BLE001
        raise ValueError("Could not decode uploaded document.") from exc

    # Try to parse as PDF
    try:
        reader = PdfReader(BytesIO(data))
        pages = [page.extract_text() or "" for page in reader.pages]
        text = "\n".join(pages)
        if text.strip():
            return text
    except Exception:
        # Not a PDF or parsing failed; fall through to text decode
        pass

    try:
        text = data.decode("utf-8")
        if text.strip():
            return text
    except UnicodeDecodeError:
        raise ValueError("Unsupported file encoding for extraction.")

    raise ValueError("Document appears to be empty.")
