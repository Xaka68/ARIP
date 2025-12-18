import os, json
from typing import List, Optional
from pydantic import BaseModel, Field
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import PydanticOutputParser
from langchain_google_genai import ChatGoogleGenerativeAI

# Pydantic Models for Extraction
class ModuleData(BaseModel):
    module_id: Optional[str] = Field(description="Course Code, e.g., CS101")
    title_original: Optional[str] = Field(description="The title as it appears in the text")
    university_name: Optional[str] = Field(description="Name of the issuing institution")
    credits: Optional[float] = Field(description="Number of credits (Float or Integer, e.g., 6.0)")
    total_hours: Optional[float] = Field(description="Total workload in hours")
    contact_hours: Optional[float] = Field(description="Lecture/Lab hours")
    self_study_hours: Optional[float] = Field(description="Self study hours")
    content: Optional[str] = Field(description="The syllabus, topics list, or curriculum description")
    intended_learning_outcomes: Optional[str] = Field(description="Skills, competencies, or learning objectives")
    description_of_examination_method: Optional[str] = Field(description="e.g., Written exam 90 min")

# Pydantic Models for Comparison
class GapAnalysis(BaseModel):
    missing_topics: List[str] = Field(description="List of strings (Concepts present in TUM but missing in ALL applicant modules)")
    covered_topics: List[str] = Field(description="List of strings (Concepts covered by at least one applicant module)")

class WorkloadComparison(BaseModel):
    status: str = Field(description="'Sufficient', 'Insufficient', 'Unclear'")
    details: str = Field(description="e.g., 'Combined Applicant Workload: 180h (Course A + Course B) vs TUM: 180h'")

class Evaluation(BaseModel):
    match_probability: int = Field(description="Integer (0-100) representing the percentage of the TARGET module's content covered by the Applicant modules")
    recommendation: str = Field(description="'Approve', 'Review Required', 'Reject'")
    reasoning: str = Field(description="Concise explanation of how the combined courses meet or fail the requirements")
    gap_analysis: GapAnalysis
    workload_comparison: WorkloadComparison

class AIService:
    def __init__(self):
        self.llm = ChatGoogleGenerativeAI(
            model="gemini-2.5-flash",
            temperature=0,
            google_api_key=os.environ.get("GEMINI_API_KEY"),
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
                    2. Compare the workload (credits/hours). Note that a deviation of up to 20% in hours is acceptable.
                    3. Identify specific "gaps"—topics required by the TUM module that are missing from  the Applicant module.

                    Scoring Rules:
                    1. The match_probability represents the percentage of the TARGET module's content covered by the Applicant modules.
                    2. If the number of missing topics exceeds the number of covered topics, the score MUST be below 50%.
                    3. If critical topics are missing, the score cannot exceed 70%.
                    4. Workload mismatches (>20% difference) should penalize the score.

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
