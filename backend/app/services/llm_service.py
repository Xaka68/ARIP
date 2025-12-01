from __future__ import annotations

import base64
from io import BytesIO
from typing import List

from langchain_core.output_parsers import JsonOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI
from pydantic import BaseModel
from pypdf import PdfReader

from app.core.config import Settings, get_settings
from app.schemas.llm_schema import CompareResponse, ExtractResponse


class _ComparisonModel(BaseModel):
    analysis: str
    similarityScore: int


class _ExtractionModel(BaseModel):
    text: str


class AIService:
    """LangChain-powered AI helper that currently talks to Gemini but can be swapped later."""

    def __init__(self, settings: Settings | None = None) -> None:
        settings = settings or get_settings()
        if settings.ai_provider != "gemini":
            raise ValueError("Only Gemini provider is currently supported.")

        self.llm = ChatGoogleGenerativeAI(
            model=settings.gemini_model, google_api_key=settings.gemini_api_key
        )
        self.compare_prompt = ChatPromptTemplate.from_messages(
            [
                (
                    "system",
                    (
                        "You are an academic advisor comparing external course descriptions "
                        "with official TUM modules."
                    ),
                ),
                (
                    "human",
                    (
                        "Target module title: {target_title}\n"
                        "ECTS: {credits}\n"
                        "Target description:\n{target_description}\n\n"
                        "External course descriptions:\n{course_documents}\n\n"
                        "Compare learning outcomes, depth, workload, and alignment.\n"
                        "Write a short analysis in plain text (no markdown, no bullet points).\n"
                        "You MUST respond with ONLY a JSON object and nothing else.\n"
                        "Do NOT wrap it in ```json``` or any other markdown.\n"
                        "{format_instructions}"
                    ),
                ),
            ]
        )
        self.extract_prompt = ChatPromptTemplate.from_messages(
            [
                (
                    "system",
                    (
                        "Extract the important syllabus information from the supplied module description. "
                        "Return the extracted summary as JSON.\n"
                        "You MUST respond with ONLY a JSON object and nothing else.\n"
                        "Do NOT wrap it in ```json``` or any other markdown.\n"
                    ),
                ),
                ("human", "{document_blob}\n{format_instructions}"),
            ]
        )

    def compare_courses(
        self,
        course_documents: List[str],
        target_title: str,
        target_description: str,
        credits: int,
    ) -> CompareResponse:
        parser = JsonOutputParser(pydantic_object=_ComparisonModel)
        chain = self.compare_prompt | self.llm | parser
        payload = {
            "target_title": target_title,
            "target_description": target_description,
            "credits": credits,
            "course_documents": "\n---\n".join(course_documents),
            "format_instructions": parser.get_format_instructions(),
        }

        result = chain.invoke(payload)

        # If parser returned a Pydantic model, turn into a dict
        if hasattr(result, "model_dump"):
            result = result.model_dump()

        # Normalize analysis: if it's a list, join into a single string
        analysis = result.get("analysis")
        if isinstance(analysis, list):
            result["analysis"] = "\n".join(analysis)

        return CompareResponse(**result)

    def extract_text(self, base64_blob: str, mime_type: str) -> ExtractResponse:
        """Use the LLM for quick summarisation/OCR style extraction."""
        raw_text = self._decode_to_text(base64_blob, mime_type)
        parser = JsonOutputParser(pydantic_object=_ExtractionModel)
        chain = self.extract_prompt | self.llm | parser
        result = chain.invoke(
            {
                "document_blob": raw_text,
                "format_instructions": parser.get_format_instructions(),
            }
        )
        return ExtractResponse(**result)

    def _decode_to_text(self, base64_blob: str, mime_type: str) -> str:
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
