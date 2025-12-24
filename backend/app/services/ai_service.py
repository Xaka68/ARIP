import json
from app.core.config import Settings
from app.schemas.ai_dto import ModuleData, Evaluation

import logging
import base64

# Imports for LangChain and Google Gemini
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import PydanticOutputParser
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import HumanMessage
logger = logging.getLogger(__name__)
## TODO : Create methods to interact with the AI @Xavier, @Luca @Oumaima

class AIService:
    def __init__(self, settings: Settings):
        self.llm = ChatGoogleGenerativeAI(
            model=settings.gemini_model,
            google_api_key=settings.gemini_api_key,
            temperature=0,
            response_mime_type="application/json",
        )

    # Extract structured module data from raw text
    def extract_module_data(self, raw_text: str) -> ModuleData:
        parser = PydanticOutputParser(pydantic_object=ModuleData)

        template = """
        You are an AI Data Extraction Specialist for an academic credit recognition portal.
        Your task is to extract structured course information from the provided raw text (derived from a university course description PDF).

        Rules:
        1. Missing Data: If a specific field is not found in the text, use null. Do not hallucinate or guess values.
        2. Data Cleaning: Remove standard PDF artifacts (e.g., page numbers like "Page 1 of 3", headers/footers) from the content strings.
        3. Keep numeric fields numeric (credits/hours). If a range is given, use the most representative single value.

        {format_instructions}

        Raw Input Text: {raw_text}
        """
        prompt = ChatPromptTemplate.from_template(template)

        chain = prompt | self.llm | parser

        return chain.invoke({
            "raw_text": raw_text,
            "format_instructions": parser.get_format_instructions(),
        })

    # Compare extracted module data against reference TUM module data
    def compare_module_data(self, extracted_data, reference_data) -> Evaluation:
        # Handle multiple modules (up to 4)
        if not isinstance(extracted_data, list):
            extracted_data = [extracted_data]

        applicant_modules_str = ""
        for i, module in enumerate(extracted_data[:4]):
            # Convert Pydantic model to dict for JSON serialization
            if hasattr(module, "model_dump"):
                module_dict = module.model_dump()
            else:
                module_dict = module
            applicant_modules_str += f"Applicant Module {i+1}:\n{json.dumps(module_dict, indent=2)}\n\n"

        parser = PydanticOutputParser(pydantic_object=Evaluation)

        template = """
        You are an Academic Credit Evaluator AI.
        Your task is to compare one or more Applicant Modules (external) against a TUM Module (internal target) to determine if they are equivalent.

        Instructions:
        1. Analyze the semantic similarity of the "content" and "intended_learning_outcomes".
        2. Compare the workload (credits/hours).
        3. Identify specific topics and categorize them as: Covered (fully addressed), Partially Covered (addressed partially or with some reservations), or Not Covered (missing from applicant modules).

        Scoring Rules:
        1. The match_probability represents the percentage of the TARGET module's content covered by the Applicant modules.
        2. Only 'Covered' and 'Partially Covered' topics contribute to the match_probability. 'Not Covered' topics reduce the score.
        3. If the number of 'Not Covered' topics exceeds the number of 'Covered' topics, the score MUST be below 50%.
        4. If critical topics are 'Not Covered', the score cannot exceed 70%.
        5. Workload: Only penalize the score if the Applicant module has FEWER hours than the TUM module (by more than 20%). Having MORE hours is acceptable and should not be penalized.

        Input Data 1: TUM Module (Target)
        {reference_data_str}

        Input Data 2: Applicant Modules (Source)
        {applicant_modules_str}

        {format_instructions}
        """
        prompt = ChatPromptTemplate.from_template(template)

        chain = prompt | self.llm | parser

        return chain.invoke({
            "reference_data_str": json.dumps(reference_data, indent=2),
            "applicant_modules_str": applicant_modules_str,
            "format_instructions": parser.get_format_instructions(),
        })

    def perform_visual_ocr(self, image_bytes_list):
        logger.info(f"Triggering Gemini Visual OCR for {len(image_bytes_list)} images.")

        content_parts = []

        instruction_text = """
        # Role
        Act as an Intelligent OCR Engine. You possess deep knowledge of university transcript, module descriptions layouts.
        
        # Context
        The user will provide images or PDF pages of academic module descriptions. These documents may contain complex layouts (multiple columns), watermarks, or visual noise.
        
        # Objective
        Your task is to analyze the provided document, filter out visual noise, and extract all of text.
        
        # Guidelines
        - **Layout Awareness:** Detect multi-column layouts automatically. Read logically (top-down, left-right within columns) rather than strictly line-by-line across the whole page.
        - **Noise Reduction:** Ignore headers/footers (e.g., "Page 1 of 5"), watermarks, or stamps unless they contain critical grading information.
        - **Data Integrity:** Do not hallucinate data. If a credit value or text or grade is illegible, mark it as `[Unknown]`.
        """
        content_parts.append({"type": "text", "text": instruction_text})

        for img_bytes in image_bytes_list:
            b64_data = base64.b64encode(img_bytes).decode("utf-8")
            content_parts.append({
                "type": "image_url",
                "image_url": f"data:image/jpeg;base64,{b64_data}"
            })

        message = HumanMessage(content=content_parts)

        response = self.llm.invoke([message])
        return response.content