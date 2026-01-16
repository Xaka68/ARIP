# REST API Documentation - Course Recognition Platform

This document provides a comprehensive overview of all REST APIs exposed by the backend and details about which frontend functions call them.

---

## 📋 API Overview

The backend exposes **8 REST API endpoints** organized into 4 main categories:

1. **Modules API** - Managing TUM course modules
2. **Submissions API** - Student application submissions
3. **AI Comparison API** - AI-powered course comparison
4. **AI Extraction & Translation APIs** - Document processing and system translation

---

## 1. Modules API

### `GET /api/modules`
**Backend:** [`modules.py:14-18`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/backend/app/api/routes/modules.py#L14-L18)

**Purpose:** Fetches all available TUM modules from the database.

**Response:** List of module objects containing:
- `module_no` - Module identifier
- `credits` - ECTS credits
- `title` - Course title
- `description` - Course description

**Frontend Caller:**
- **Function:** `api.fetchModules()` in [`api.ts:51`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/services/api.ts#L51)
- **Used by:** [`AppShell.tsx:49`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/app/AppShell.tsx#L49)
- **Purpose:** Loads module catalog when the app initializes, populating the dropdown for students to select which TUM module they want to get recognized.

---

### `POST /api/modules`
**Backend:** [`modules.py:21-33`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/backend/app/api/routes/modules.py#L21-L33)

**Purpose:** Creates a new TUM module in the database.

**Request Body:**
```json
{
  "module_no": "IN0001",
  "credits": 6,
  "title": "Introduction to Computer Science",
  "description": "Fundamentals of programming..."
}
```

**Response:** The created module object with status `201 CREATED`

**Error Handling:** Returns `409 CONFLICT` if module with same number already exists.

**Frontend Caller:** Not directly called by the current frontend implementation (likely an admin/setup feature).

---

## 2. Submissions API

### `GET /api/submissions`
**Backend:** [`submissions.py:14-18`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/backend/app/api/routes/submissions.py#L14-L18)

**Purpose:** Retrieves all student submissions from the database.

**Response:** List of submission objects containing:
- Personal info (name, email, student ID)
- Recognition groups (external courses to be recognized)
- Grade transcript
- Grading/credit systems
- Status and evaluations

**Frontend Callers:**
- **Function:** `api.fetchSubmissions()` in [`api.ts:66`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/services/api.ts#L66)
- **Used by:**
  1. [`ProfessorView.tsx:45`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/professor/ProfessorView/ProfessorView.tsx#L45) - Professor dashboard to review submissions
  2. [`AdministrativeView.tsx:55`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/admin/AdministrativeView/AdministrativeView.tsx#L55) - Admin view to manage all submissions
  3. [`StudentSubmissions.tsx:84`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/student/StudentView/StudentSubmissions.tsx#L84) - Students viewing their own submissions

---

### `POST /api/submissions`
**Backend:** [`submissions.py:21-27`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/backend/app/api/routes/submissions.py#L21-L27)

**Purpose:** Creates a new student submission for course recognition.

**Request Body:**
```json
{
  "personalInfo": {
    "name": "John Doe",
    "email": "john@example.com",
    "studentId": "12345"
  },
  "recognitions": [
    {
      "tumModuleId": "IN0001",
      "externalModules": [...]
    }
  ],
  "gradeTranscript": "base64_encoded_pdf",
  "gradingSystem": "1.0-5.0",
  "creditSystem": "ECTS",
  "gradingSystemTranslation": {...},
  "creditSystemTranslation": {...},
  "additionalNotes": "..."
}
```

**Response:** The created submission object with status `201 CREATED`

**Frontend Caller:**
- **Function:** `api.createSubmission()` in [`api.ts:52-65`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/services/api.ts#L52-L65)
- **Used by:** [`StudentView.tsx:289`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/student/StudentView/StudentView.tsx#L289)
- **Purpose:** Student submits their recognition application after filling out the form and getting AI evaluations.

---

### `PATCH /api/submissions/{submission_id}/recognitions/{recognition_id}`
**Backend:** [`submissions.py:30-48`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/backend/app/api/routes/submissions.py#L30-L48)

**Purpose:** Updates a specific recognition entry within a submission (used for status changes, adding notes, evaluations, etc.).

**Request Body:**
```json
{
  "status": "approved",
  "finalized": true,
  "notes": "Approved with conditions",
  "evaluation": {...},
  "professorSubmission": {...},
  "message": {
    "role": "professor",
    "content": "This looks good"
  }
}
```

**Response:** The updated full submission object

**Error Handling:** Returns `404` if submission or recognition not found.

**Frontend Callers:**
- **Function:** `api.updateRecognition()` in [`api.ts:67-89`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/services/api.ts#L67-L89)
- **Used by:**
  1. [`ProfessorView.tsx:132`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/professor/ProfessorView/ProfessorView.tsx#L132) - Professor approves/rejects recognition
  2. [`ProfessorView.tsx:161`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/professor/ProfessorView/ProfessorView.tsx#L161) - Professor adds messages
  3. [`AdministrativeView.tsx:113`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/admin/AdministrativeView/AdministrativeView.tsx#L113) - Admin finalizes decision
  4. [`AdministrativeView.tsx:145`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/admin/AdministrativeView/AdministrativeView.tsx#L145) - Admin adds notes
  5. [`AdministrativeView.tsx:185`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/admin/AdministrativeView/AdministrativeView.tsx#L185) - Admin updates status
  6. [`AdministrativeView.tsx:219`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/admin/AdministrativeView/AdministrativeView.tsx#L219) - Admin adds messages
  7. [`StudentSubmissions.tsx:119`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/student/StudentView/StudentSubmissions.tsx#L119) - Student adds clarifications/messages

---

## 3. AI Comparison API

### `POST /api/ai/compare`
**Backend:** [`ai_compare.py:18-75`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/backend/app/api/routes/ai_compare.py#L18-L75)

**Purpose:** Uses AI (LangChain + Gemini) to:
1. Extract structured data from raw external course text
2. Compare external courses against a TUM reference module
3. Generate similarity scores and recommendations

**Request Body:**
```json
{
  "tum_module_id": "IN0001",
  "external_modules": [
    {
      "raw_text": "Course description...",
      "module_title": "CS101",
      "module_code": "CS101",
      "student_credits": "6",
      "student_grade": "A"
    }
  ],
  "credit_system_translation": {...},
  "grading_system_translation": {...}
}
```

**Response:** An `Evaluation` object containing:
- Similarity scores (0-100)
- AI analysis and recommendations
- Extracted module details
- Credit/grade calculations

**Error Handling:** Returns `429 TOO_MANY_REQUESTS` if LLM rate limit exceeded.

**Frontend Caller:**
- **Function:** `api.compareCourses()` in [`api.ts:90-116`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/services/api.ts#L90-L116)
- **Used by:** [`StudentView.tsx:229`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/student/StudentView/StudentView.tsx#L229)
- **Purpose:** Student clicks "Evaluate with AI" button after selecting TUM module and adding external course descriptions. The AI provides an instant assessment of whether their external course(s) match the TUM requirements.

---

## 4. AI Extraction & Translation APIs

### `POST /api/extract`
**Backend:** [`external_module_extraction.py:14-31`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/backend/app/api/routes/external_module_extraction.py#L14-L31)

**Purpose:** Extracts plain text from uploaded course documents (PDFs, images, etc.) using AI.

**Request Body:**
```json
{
  "external_module_document": "base64_encoded_document",
  "mime_type": "application/pdf"
}
```

**Response:**
```json
{
  "raw_text_external_module": "Extracted course description text..."
}
```

**Error Handling:**
- `429 TOO_MANY_REQUESTS` - LLM rate limit
- `400 BAD_REQUEST` - Invalid document or mime type

**Frontend Caller:**
- **Function:** `api.extractCourseText()` in [`api.ts:117-124`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/services/api.ts#L117-L124)
- **Used by:** [`RecognitionGroup.tsx:142`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/student/RecognitionGroup.tsx#L142)
- **Purpose:** When student uploads a PDF/image of their course syllabus, this extracts the text content automatically so they don't have to manually type it.

---

### `POST /api/ai/system-translation/credit`
**Backend:** [`system_translation.py:19-29`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/backend/app/api/routes/system_translation.py#L19-L29)

**Purpose:** Uses AI to translate a foreign university's credit system to ECTS equivalents by analyzing uploaded documents (e.g., transcript, handbook).

**Request Body:**
```json
{
  "document_base64": "base64_encoded_document",
  "mime_type": "application/pdf"
}
```

**Response:** A `CreditSystemTranslation` object containing:
- Conversion rules/formulas
- Examples
- Confidence level

**Error Handling:**
- `429 TOO_MANY_REQUESTS` - LLM rate limit
- `400 BAD_REQUEST` - Invalid document

**Frontend Caller:**
- **Function:** `api.translateCreditSystem()` in [`api.ts:125-132`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/services/api.ts#L125-L132)
- **Used by:** [`StudentView.tsx:260`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/student/StudentView/StudentView.tsx#L260)
- **Purpose:** Student uploads their university's credit system documentation, and AI figures out how to convert their credits to ECTS (e.g., "1 US credit = 2 ECTS").

---

### `POST /api/ai/system-translation/grading`
**Backend:** [`system_translation.py:32-42`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/backend/app/api/routes/system_translation.py#L32-L42)

**Purpose:** Uses AI to translate a foreign university's grading system to TUM's grading scale by analyzing uploaded documents.

**Request Body:**
```json
{
  "document_base64": "base64_encoded_document",
  "mime_type": "application/pdf"
}
```

**Response:** A `GradingSystemTranslation` object containing:
- Conversion table (e.g., "A = 1.0", "B = 1.7")
- Grading scale explanation
- Confidence level

**Error Handling:**
- `429 TOO_MANY_REQUESTS` - LLM rate limit
- `400 BAD_REQUEST` - Invalid document

**Frontend Caller:**
- **Function:** `api.translateGradingSystem()` in [`api.ts:133-140`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/services/api.ts#L133-L140)
- **Used by:** [`StudentView.tsx:266`](file:///Users/jerrytakou/University/TUM/Semester%202/generative%20AI%20course/arip/frontend/features/student/StudentView/StudentView.tsx#L266)
- **Purpose:** Student uploads their university's grading scale documentation, and AI converts it to TUM's 1.0-5.0 scale (e.g., "A = 1.0, B = 1.3").

---

## 🔄 Complete API Flow Diagram

```mermaid
graph TB
    subgraph Frontend["Frontend (React)"]
        AppShell[AppShell.tsx]
        StudentView[StudentView.tsx]
        RecognitionGroup[RecognitionGroup.tsx]
        ProfessorView[ProfessorView.tsx]
        AdminView[AdministrativeView.tsx]
        StudentSubmissions[StudentSubmissions.tsx]
    end

    subgraph API["API Layer (api.ts)"]
        fetchModules[fetchModules]
        createSubmission[createSubmission]
        fetchSubmissions[fetchSubmissions]
        updateRecognition[updateRecognition]
        compareCourses[compareCourses]
        extractCourseText[extractCourseText]
        translateCredit[translateCreditSystem]
        translateGrading[translateGradingSystem]
    end

    subgraph Backend["Backend (FastAPI)"]
        ModulesAPI[GET/POST /api/modules]
        SubmissionsAPI[GET/POST /api/submissions]
        UpdateAPI[PATCH /api/submissions/:id/recognitions/:id]
        CompareAPI[POST /api/ai/compare]
        ExtractAPI[POST /api/extract]
        CreditAPI[POST /api/ai/system-translation/credit]
        GradingAPI[POST /api/ai/system-translation/grading]
    end

    subgraph Services["Backend Services"]
        ModuleService[ModuleService]
        SubmissionService[SubmissionService]
        AIService[AIService + LangChain]
        ExtractionService[ExtractionService]
    end

    subgraph External["External Services"]
        Gemini[Google Gemini LLM]
        PostgreSQL[(PostgreSQL DB)]
    end

    AppShell -->|loads modules| fetchModules
    StudentView -->|submits application| createSubmission
    StudentView -->|AI evaluation| compareCourses
    StudentView -->|translate systems| translateCredit
    StudentView -->|translate systems| translateGrading
    RecognitionGroup -->|extract PDF text| extractCourseText
    ProfessorView -->|loads submissions| fetchSubmissions
    ProfessorView -->|approve/reject| updateRecognition
    AdminView -->|loads submissions| fetchSubmissions
    AdminView -->|finalize/update| updateRecognition
    StudentSubmissions -->|view own| fetchSubmissions
    StudentSubmissions -->|add message| updateRecognition

    fetchModules --> ModulesAPI
    createSubmission --> SubmissionsAPI
    fetchSubmissions --> SubmissionsAPI
    updateRecognition --> UpdateAPI
    compareCourses --> CompareAPI
    extractCourseText --> ExtractAPI
    translateCredit --> CreditAPI
    translateGrading --> GradingAPI

    ModulesAPI --> ModuleService
    SubmissionsAPI --> SubmissionService
    UpdateAPI --> SubmissionService
    CompareAPI --> AIService
    ExtractAPI --> ExtractionService
    CreditAPI --> AIService
    GradingAPI --> AIService

    ModuleService --> PostgreSQL
    SubmissionService --> PostgreSQL
    AIService --> Gemini
    ExtractionService --> Gemini
```

---

## 📊 Summary Statistics

| Category | Endpoint Count | Frontend Functions | Frontend Callers |
|----------|----------------|-------------------|------------------|
| Modules | 2 | 1 (fetchModules) | 1 component |
| Submissions | 3 | 3 (create, fetch, update) | 6 components |
| AI Comparison | 1 | 1 (compareCourses) | 1 component |
| AI Extraction/Translation | 3 | 3 (extract, translateCredit, translateGrading) | 2 components |
| **TOTAL** | **8** | **8** | **10 unique usages** |

---

## 🎯 User Roles & API Usage

### Student Role
- **Reads:** TUM modules (`GET /api/modules`)
- **Writes:** New applications (`POST /api/submissions`)
- **AI Features:**
  - Extract course text from PDFs (`POST /api/extract`)
  - Translate credit system (`POST /api/ai/system-translation/credit`)
  - Translate grading system (`POST /api/ai/system-translation/grading`)
  - Compare courses (`POST /api/ai/compare`)
- **Updates:** Add messages to submissions (`PATCH /api/submissions/:id/recognitions/:id`)

### Professor Role
- **Reads:** All submissions (`GET /api/submissions`)
- **Writes:** Approval/rejection decisions (`PATCH /api/submissions/:id/recognitions/:id`)
- **Updates:** Add feedback messages

### Admin Role
- **Reads:** All submissions (`GET /api/submissions`)
- **Writes:** Final decisions, status changes, notes (`PATCH /api/submissions/:id/recognitions/:id`)
- **Manages:** Complete submission lifecycle

---

## 🔐 Technical Details

### Authentication
Currently, the API does not implement authentication (CORS is configured, but no JWT/OAuth). This appears to be a prototype/educational project.

### Database
All data is persisted in **PostgreSQL** via SQLAlchemy ORM.

### AI Provider
- **LangChain** framework for AI orchestration
- **Google Gemini** as the LLM provider
- Configured via environment variables (`GEMINI_API_KEY`)

### Error Handling
- **422 Unprocessable Entity** - Validation errors
- **404 Not Found** - Resource not found
- **409 Conflict** - Duplicate resources
- **429 Too Many Requests** - LLM rate limiting
- **400 Bad Request** - Invalid input

### Data Formats
- All API communication uses **JSON**
- File uploads use **base64 encoding**
- Supported mime types: PDFs, images, text files
