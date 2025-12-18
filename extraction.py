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

    optimized_prompt = f"""
    You are an AI Data Extraction Specialist for an academic credit recognition portal. 
    Your task is to extract structured course information from the provided raw text (derived from a university course description PDF).

    Rules:
    1. Output Format: Return only a valid JSON object. Do not wrap it in code blocks or include markdown.
    2. Missing Data: If a specific field is not found in the text, use null. Do not hallucinate or guess values.
    3. Data Cleaning: Remove standard PDF artifacts (e.g., page numbers like "Page 1 of 3", headers/footers) from the content strings.

    {{
      "module_id": "String (Course Code, e.g., CS101)",
      "title_original": "String (The title as it appears in the text)",
      "university_name": "String (Name of the issuing institution)",
      "credits": "Number (Float or Integer, e.g., 6.0)",
      "total_hours": "Number (Total workload in hours)",
      "contact_hours": "Number (Lecture/Lab hours)",
      "self_study_hours": "Number",
      "content": "String (The syllabus, topics list, or curriculum description)",       
      "intended_learning_outcomes": "String (Skills, competencies, or learning objectives)",
      "description_of_examination_method": "String (e.g., Written exam 90 min)"
    }}

    Raw Input Text: {raw_text}
    """

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=optimized_prompt,
        config={
            "response_mime_type": "application/json",
            "temperature": 0,
        }
    )

    # Return the parsed JSON data
    if response.text is None:
        sys.exit("No response received from Gemini AI.")
    else:
        return json.loads(response.text)