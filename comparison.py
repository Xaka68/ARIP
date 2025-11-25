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

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config={
            "response_mime_type": "application/json",
            "response_schema": ComparisonResult,
            "temperature": 0.1,
        }
    )
    
    # Return the parsed JSON comparison result
    if response.text is None:
        sys.exit("No response received from Gemini AI.")
    else:
        return json.loads(response.text)