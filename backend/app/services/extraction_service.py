from __future__ import annotations

"""Utilities for extracting text from uploaded documents."""

from app.utils.file_decode import decode_base64_to_text


# TODO : Extend to support more file types and extraction methods, @Wen

class ExtractionService:
    """Extract text content from base64-encoded files."""

    def extract_text(self, file_base64: str) -> str:
        """Decode base64 input and return extracted text."""

        return decode_base64_to_text(file_base64)
