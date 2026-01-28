from pydantic import BaseModel, Field
from typing import List, Optional

class CalculationDetails(BaseModel):
    formula: str = Field(description="Formula used for the conversion.")
    steps: List[str] = Field(description="Step-by-step calculation with substitutions.")
    result: Optional[float | str] = Field(
        default=None, description="Final converted value or [Unknown]."
    )
    assumptions: Optional[List[str]] = Field(
        default=None, description="Assumptions or missing values used in the calculation."
    )


# Pydantic Models for Extraction
class ModuleData(BaseModel):
    module_id: Optional[str] = Field(description="Course Code, e.g., CS101")
    title_original: Optional[str] = Field(description="The title as it appears in the text")
    university_name: Optional[str] = Field(description="Name of the issuing institution")
    credits: Optional[float] = Field(description="Number of credits (Float or Integer, e.g., 6.0)")
    ects_credits: Optional[float] = Field(description="Converted ECTS credits, if derivable.")
    total_hours: Optional[float] = Field(description="Total workload in hours")
    contact_hours: Optional[float] = Field(description="Lecture/Lab hours")
    self_study_hours: Optional[float] = Field(description="Self study hours")
    content: Optional[str] = Field(description="The syllabus, topics list, or curriculum description")
    intended_learning_outcomes: Optional[str] = Field(description="Skills, competencies, or learning objectives")
    description_of_examination_method: Optional[str] = Field(description="e.g., Written exam 90 min")
    tum_grade: Optional[float] = Field(description="Converted grade on the TUM scale, if derivable.")
    credits_calculation: Optional[CalculationDetails] = Field(
        default=None, description="Calculation steps for converting credits to ECTS."
    )
    grade_calculation: Optional[CalculationDetails] = Field(
        default=None, description="Calculation steps for converting grade to the TUM scale."
    )

# Pydantic Models for Comparison
class GapAnalysis(BaseModel):
    covered: List[str] = Field(description="List of strings (Concepts fully covered by the Applicant modules)")
    partially_covered: List[str] = Field(description="List of strings (Concepts partially covered by the Applicant modules)")
    not_covered: List[str] = Field(description="List of strings (Concepts present in TUM but not covered in ANY applicant module)")

class WorkloadComparison(BaseModel):
    status: str = Field(description="'Sufficient', 'Insufficient', 'Unclear'")
    details: str = Field(description="e.g., 'Combined Applicant Workload: 180h (Course A + Course B) vs TUM: 180h'")

class ModuleCalculationSummary(BaseModel):
    module_id: Optional[str] = None
    title_original: Optional[str] = None
    credits_calculation: Optional[CalculationDetails] = None
    grade_calculation: Optional[CalculationDetails] = None


class MasteryData(BaseModel):
    domain: str = Field(description="The specific sub-topic or domain identified by the AI (e.g., 'Vector Spaces', 'Asymptotic Analysis')")
    score: int = Field(description="Score from 0-100 representing the depth and breadth coverage compared to TUM requirements")
    justification: str = Field(description="A clear explanation of why this score was given, noting specifically what was covered vs what was missing in terms of depth.")

class Evaluation(BaseModel):
    match_probability: int = Field(description="Integer (0-100) representing the percentage of the TARGET module's content covered by the Applicant modules")
    recommendation: str = Field(description="'Approve', 'Review Required', 'Reject'")
    reasoning: str = Field(description="Concise explanation of how the combined courses meet or fail the requirements")
    gap_analysis: GapAnalysis
    workload_comparison: WorkloadComparison
    mastery_map: List[MasteryData] = Field(
        default_factory=list, 
        description="A list of core academic domains identified dynamically by the AI and their coverage justification."
    )
    module_calculations: Optional[List[ModuleCalculationSummary]] = Field(
        default=None, description="Converted credits and grades for each applicant module."
    )


class CreditSystemTranslation(BaseModel):
    summary: str = Field(description="Short explanation of the credit system and ECTS conversion.")
    ects_formula: str = Field(description="Formula used to convert to ECTS.")
    calculation_steps: List[str] = Field(description="Step-by-step calculation with explicit substitutions.")
    assumptions: Optional[List[str]] = Field(
        default=None,
        description="Any missing values or assumptions needed for the conversion.",
    )


class GradingSystemTranslation(BaseModel):
    summary: str = Field(description="Short explanation of the grading system conversion to TUM grading.")
    tum_formula: str = Field(description="TUM grading formula used for conversion.")
    calculation_steps: List[str] = Field(description="Step-by-step calculation with explicit substitutions.")
    assumptions: Optional[List[str]] = Field(
        default=None,
        description="Any missing values or assumptions needed for the conversion.",
    )


class ExternalModuleInput(BaseModel):
    raw_text: str
    module_title: Optional[str] = None
    module_code: Optional[str] = None
    student_credits: Optional[str] = None
    student_grade: Optional[str] = None


class ModuleComparisonRequest(BaseModel):
    tum_module_id: str
    external_modules: List[ExternalModuleInput]
    credit_system_translation: Optional[CreditSystemTranslation] = None
    grading_system_translation: Optional[GradingSystemTranslation] = None

class ExternalModulesExtractionRequest(BaseModel):
    external_module_document: str
    mime_type: str

class ExternalModulesExtractionResponse(BaseModel):
    raw_text_external_module: str


class SystemTranslationRequest(BaseModel):
    document_base64: str
    mime_type: str


# Semantic Search-Related Schemas
class ContentAndOutcomes(BaseModel):
    """Lightweight extraction for semantic search query."""
    content: Optional[str] = None
    intended_learning_outcomes: Optional[str] = None


class ModuleSuggestion(BaseModel):
    """Single TUM module suggestion from the hyde semantic search."""
    module_id: str
    title: str
    similarity_score: float
    brief_description: Optional[str] = None
    keywords: List[str] = []
    credits: Optional[float] = None
    level: Optional[str] = None


class SuggestModulesRequest(BaseModel):
    """Request payload for /extract/suggest endpoint."""
    raw_texts: List[str]


class ModuleSuggestionsResponse(BaseModel):
    """Response payload with top suggestions."""
    suggestions: List[ModuleSuggestion]

