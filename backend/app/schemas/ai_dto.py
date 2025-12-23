from pydantic import BaseModel, Field
from typing import List, Optional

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
    covered: List[str] = Field(description="List of strings (Concepts fully covered by the Applicant modules)")
    partially_covered: List[str] = Field(description="List of strings (Concepts partially covered by the Applicant modules)")
    not_covered: List[str] = Field(description="List of strings (Concepts present in TUM but not covered in ANY applicant module)")

class WorkloadComparison(BaseModel):
    status: str = Field(description="'Sufficient', 'Insufficient', 'Unclear'")
    details: str = Field(description="e.g., 'Combined Applicant Workload: 180h (Course A + Course B) vs TUM: 180h'")

class Evaluation(BaseModel):
    match_probability: int = Field(description="Integer (0-100) representing the percentage of the TARGET module's content covered by the Applicant modules")
    recommendation: str = Field(description="'Approve', 'Review Required', 'Reject'")
    reasoning: str = Field(description="Concise explanation of how the combined courses meet or fail the requirements")
    gap_analysis: GapAnalysis
    workload_comparison: WorkloadComparison


class ModuleComparisonRequest(BaseModel):
    tum_module_id: str
    raw_text_external_modules: List[str]

class ExternalModulesExtractionRequest(BaseModel):
    external_module_document: str
    mime_type: str

class ExternalModulesExtractionResponse(BaseModel):
    raw_text_external_module: str