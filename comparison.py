import os, sys, json
from google import genai
from custom_types import ComparisonResult

# Function to compare extracted module data with reference data from TUM
def compare_module_data(extracted_data, reference_data):

    client = genai.Client(api_key = os.environ["GEMINI_API_KEY"])

    prompt = f"""
    You are an expert in university course accreditation.
    Your task is to compare two sets of module data to assess their alignment in terms of topics covered and learning outcomes.

    **Extracted Module Data:**
    {json.dumps(extracted_data, indent=2)}

    **Reference Module Data (TUM):**
    {json.dumps(reference_data, indent=2)}

    **Task:**
    Determine if the Student's previous module is sufficient to accredit (replace) the Target Module.
    Compare the semantic meaning of the topics, not just keywords.

    **Rules for Scoring:**
    1. The 'overlap_percentage' represents how much of the **TARGET** module is covered by the STUDENT module.
    2. Ignore extra topics in the Student module that are not relevant to the Target.   
    3. Allow for synonym matching (e.g., "Java Programming" covers "Object Oriented Basics").
    4. If a critical topic in the Target is missing in the Student module, the score must be under 80%.
    """

    # Handle multiple modules (up to 4)
    if not isinstance(extracted_data, list):
        extracted_data = [extracted_data]

    applicant_modules_str = ""
    for i, module in enumerate(extracted_data[:4]):
        applicant_modules_str += f"Applicant Module {i+1}:\n{json.dumps(module, indent=2)}\n\n"

    comparison_prompt = f"""
    You are an Academic Credit Evaluator AI.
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
    {json.dumps(reference_data, indent=2)}

    Input Data 2: Applicant Modules (Source)
    {applicant_modules_str}

    {{
      "evaluation": {{
        "match_probability": "Integer (0-100)",
        "recommendation": "String ('Approve', 'Review Required', 'Reject')",
        "reasoning": "String (Concise explanation of how the combined courses meet or fail the requirements)",
        "gap_analysis": {{
          "missing_topics": ["List of strings (Concepts present in TUM but missing in ALL applicant modules)"],
          "covered_topics": ["List of strings (Concepts covered by at least one applicant module)"]
        }},
        "workload_comparison": {{
          "status": "String ('Sufficient', 'Insufficient', 'Unclear')",
          "details": "String (e.g., 'Combined Applicant Workload: 180h (Course A + Course B) vs TUM: 180h')"
        }}
      }}
    }}
    """

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=comparison_prompt,
        config={
            "response_mime_type": "application/json",
            #"response_schema": ComparisonResult,
            "temperature": 0,
        }
    )

    # Return the parsed JSON comparison result
    if response.text is None:
        sys.exit("No response received from Gemini AI.")
    else:
        return json.loads(response.text)