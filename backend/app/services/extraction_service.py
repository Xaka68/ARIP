import base64
import logging
from io import BytesIO
from typing import List, Tuple

from pypdf import PdfReader
from pdf2image import convert_from_bytes
import pytesseract
from PIL import Image
from langdetect import detect, LangDetectException

from app.services.ai_service import AIService

logger = logging.getLogger(__name__)


class ExtractionService:
    """
    Service responsible for extracting text from various document formats.

    This service implements a robust multi-stage pipeline for PDF processing:
    1. Native Text Extraction: Fast extraction using pypdf.
    2. Local OCR: Fallback to pytesseract if native text quality is poor.
    3. Cloud AI Extraction: Final fallback to an external AI service for complex documents.
    """

    def __init__(self, ai_service: AIService):
        """
        Initialize the ExtractionService.

        Args:
            ai_service (AIService): An instance of the AI service used for visual OCR fallback.
        """
        self.ai_service = ai_service

    def extract_text(self, base64_blob: str, mime_type: str) -> str:
        """
        Main entry point to extract text from a base64 encoded file blob.

        Handles decoding of the blob and dispatches processing based on the MIME type.
        Currently supports PDF (via pipeline) and plain text decoding.

        Args:
            base64_blob (str): The file content encoded in standard base64.
            mime_type (str): The MIME type of the file (e.g., 'application/pdf', 'text/plain').

        Returns:
            str: The extracted text content from the document.

        Raises:
            ValueError: If the blob cannot be decoded, the encoding is unsupported,
                        or the final extracted text is empty.
        """
        try:
            file_bytes = base64.b64decode(base64_blob)
        except Exception as exc:
            raise ValueError("Could not decode uploaded document.") from exc

        if "pdf" in mime_type:
            text = self._process_pdf_pipeline(file_bytes)
        else:
            try:
                text = file_bytes.decode("utf-8")
            except UnicodeDecodeError:
                raise ValueError("Unsupported file encoding.")

        if not text or not text.strip():
            raise ValueError("Document appears to be empty after processing.")

        return text

    def _process_pdf_pipeline(self, file_bytes: bytes) -> str:
        """
        Orchestrates the 3-stage extraction pipeline for PDF documents.

        1. Attempts to extract text natively.
        2. If quality is poor, converts pages to images and runs local OCR.
        3. If local OCR fails or quality is still poor, sends images to Cloud AI.

        Args:
            file_bytes (bytes): The raw binary content of the PDF file.

        Returns:
            str: The best available extracted text.

        Raises:
            ValueError: If PDF-to-image conversion fails.
        """
        # -------- Native text extraction ---------
        logger.info("Attempt 1: Attempting Native PDF Extraction...")
        text = self._native_pdf_extraction(file_bytes)

        if not self._is_text_quality_poor(text):
            logger.info("Attempt 1 Success: Native text quality is good.")
            return text

        logger.warning("Attempt 1 Failed: Text quality poor. Preparing images for OCR.")

        try:
            images = convert_from_bytes(file_bytes, fmt="jpeg", dpi=300)
        except Exception as e:
            logger.error(f"Failed to convert PDF to images: {e}")
            raise ValueError("Could not process PDF visual data.") from e

        # --- Local OCR (pytesseract) ---
        logger.info("Attempt 2: Attempting Local Tesseract OCR...")
        text = self._local_ocr_extraction(images)

        if not self._is_text_quality_poor(text):
            logger.info("Attempt 2 Success: Local OCR text quality is good.")
            return text

        # --- Attempt 3: Cloud AI Fallback (Gemini) ---
        logger.warning("Attempt 2 Failed: Local OCR quality poor. Falling back to Cloud AI.")
        return self._cloud_ai_extraction(images)

    def _native_pdf_extraction(self, file_bytes: bytes) -> str:
        """
        Extracts text using pypdf (native extraction).

        Args:
            file_bytes (bytes): The PDF file bytes.

        Returns:
            str: The concatenated text from all pages, or an empty string if extraction fails.
        """
        try:
            reader = PdfReader(BytesIO(file_bytes))
            pages = []
            for page in reader.pages:
                extracted = page.extract_text()
                if extracted:
                    pages.append(extracted)
            return "\n".join(pages)
        except Exception as e:
            logger.error(f"pypdf error: {e}")
            return ""

    def _local_ocr_extraction(self, images: List[Image.Image]) -> str:
        """
        Performs Optical Character Recognition (OCR) locally using Tesseract.

        Configured for German and English languages.

        Args:
            images (List[Image.Image]): A list of PIL Image objects representing PDF pages.

        Returns:
            str: The concatenated text from OCR, or an empty string if an error occurs.
        """
        extracted_text = []
        try:
            for img in images:
                page_text = pytesseract.image_to_string(img, lang='deu+eng')
                extracted_text.append(page_text)
            return "\n".join(extracted_text)
        except Exception as e:
            logger.error(f"pytesseract error: {e}")
            return ""

    def _cloud_ai_extraction(self, images: List[Image.Image]) -> str:
        """
        Sends document images to the configured AI Service for visual OCR.

        Args:
            images (List[Image.Image]): A list of PIL Image objects.

        Returns:
            str: The text extracted by the AI service.
        """
        image_bytes_list = []
        for img in images:
            buf = BytesIO()
            img.save(buf, format="JPEG", quality=85)
            image_bytes_list.append(buf.getvalue())

        return self.ai_service.perform_visual_ocr(image_bytes_list)

    def _is_text_quality_poor(self, text: str) -> bool:
        """
        Evaluates whether the extracted text is of sufficient quality.

        Uses heuristics based on text length and the ratio of alphanumeric characters
        to garbage characters to determine legibility.

        Args:
            text (str): The text to analyze.

        Returns:
            bool: True if the text is considered poor quality (or empty), False otherwise.
        """
        if not text:
            return True

        clean_text = text.strip()

        if len(clean_text) < 50:
            return True

        allowed_chars = set(" \n\t.,:;()[]{}'\"-|/")
        valid_count = sum(1 for c in clean_text if c.isalnum() or c in allowed_chars)

        ratio = valid_count / len(clean_text)

        # If less than 70% of the characters are valid text/punctuation, consider it bad quality.
        if ratio < 0.7:
            return True

        return False