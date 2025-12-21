import json
from app.core.config import Settings
from backend.app.schemas.ai_dto import ModuleData, Evaluation

# Imports for LangChain and Google Gemini
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import PydanticOutputParser
from langchain_google_genai import ChatGoogleGenerativeAI

## TODO : Create methods to interact with the AI @Xavier, @Luca @Oumaima

class AIService:
    def __init__(self, settings: Settings):
        self.llm = ChatGoogleGenerativeAI(
            model=settings.gemini_model,
            google_api_key=settings.gemini_api_key,
            temperature=0,
            response_mime_type="application/json" 
        )
    
    # Extract structured module data from raw text
    def extract_module_data(self, raw_text: str) -> ModuleData:
        parser = PydanticOutputParser(pydantic_object=ModuleData)

        template = """You are an AI Data Extraction Specialist for an academic credit recognition portal. 
                    Your task is to extract structured course information from the provided raw text (derived from a university course description PDF).

                    Rules:
                    1. Missing Data: If a specific field is not found in the text, use null. Do not hallucinate or guess values.
                    2. Data Cleaning: Remove standard PDF artifacts (e.g., page numbers like "Page 1 of 3", headers/footers) from the content strings.

                    {format_instructions}

                    Raw Input Text: {raw_text}
                    """
        prompt = ChatPromptTemplate.from_template(template)
        
        chain = prompt | self.llm | parser
        
        return chain.invoke({
            "raw_text": raw_text,
            "format_instructions": parser.get_format_instructions()
        })

    # Compare extracted module data against reference TUM module data
    def compare_module_data(self, extracted_data, reference_data) -> Evaluation:
        # Handle multiple modules (up to 4)
        if not isinstance(extracted_data, list):
            extracted_data = [extracted_data]

        applicant_modules_str = ""
        for i, module in enumerate(extracted_data[:4]):
            # Convert Pydantic model to dict for JSON serialization
            module_dict = module.dict() if hasattr(module, 'dict') else module
            applicant_modules_str += f"Applicant Module {i+1}:\n{json.dumps(module_dict, indent=2)}\n\n"

        parser = PydanticOutputParser(pydantic_object=Evaluation)

        template = """You are an Academic Credit Evaluator AI.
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
            "format_instructions": parser.get_format_instructions()
        })
