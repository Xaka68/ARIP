import os, sys, json
from google import genai

# Function to extract structured module data from raw syllabus text
def extract_module_data(raw_text):

    client = genai.Client(api_key = os.environ["GEMINI_API_KEY"])

    prompt = f"""
    You are a university accreditation specialist. Your task is to extract specific educational data from the raw text of a syllabus PDF.

    **Input Data:**
    {raw_text}

    **Instructions:**
    1. IGNORE administrative "fluff" such as: professor names, office hours, room numbers, email addresses, semester dates, and bibliography/textbook lists.
    2. EXTRACT only the core pedagogical content: the module title, a brief summary, the list of specific topics covered, and the learning outcomes (skills acquired).
    3. FORMAT the output as a strictly valid JSON object using the schema below.

    **JSON Schema:**
    {{
      "module_title": "string",
      "credit_points": "string or null",
      "summary": "string (2-3 sentences)",
      "topics": [
        "string (specific concept, e.g., 'Fourier Transforms')",
        "string"
      ],
      "learning_outcomes": [
        "string (e.g., 'Ability to implement quicksort')",
        "string"
      ]
    }}
    """

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config={
            "response_mime_type": "application/json",
            "temperature": 0.1,
        }
    )
    
    # Return the parsed JSON data
    if response.text is None:
        sys.exit("No response received from Gemini AI.")
    else:
        return json.loads(response.text)