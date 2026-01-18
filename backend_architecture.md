# Backend System Architecture

A comprehensive visual guide to the Course Recognition Platform backend architecture.

---

## 🏗️ High-Level Architecture

```mermaid
graph TB
    subgraph Client["Client Layer"]
        Browser[React Frontend]
    end

    subgraph API["API Layer (FastAPI)"]
        Router[Main Router]
        ModulesAPI[Modules Routes]
        SubmissionsAPI[Submissions Routes]
        AICompareAPI[AI Compare Routes]
        ExtractionAPI[Extraction Routes]
        TranslationAPI[Translation Routes]
    end

    subgraph Service["Service Layer"]
        ModuleService[Module Service]
        SubmissionService[Submission Service]
        AIService[AI Service<br/>LangChain + Gemini]
        ExtractionService[Extraction Service]
        AuthService[Auth Service]
    end

    subgraph Repository["Repository Layer"]
        ModuleRepo[Module Repository]
        AppRepo[Application Repository]
        UserRepo[User Repository]
    end

    subgraph DB["Data Layer"]
        PostgreSQL[(PostgreSQL Database)]
    end

    subgraph External["External Services"]
        Gemini[Google Gemini LLM]
    end

    Browser -->|HTTP/JSON| Router
    Router --> ModulesAPI
    Router --> SubmissionsAPI
    Router --> AICompareAPI
    Router --> ExtractionAPI
    Router --> TranslationAPI

    ModulesAPI --> ModuleService
    SubmissionsAPI --> SubmissionService
    AICompareAPI --> ModuleService
    AICompareAPI --> AIService
    ExtractionAPI --> ExtractionService
    TranslationAPI --> ExtractionService
    TranslationAPI --> AIService

    ModuleService --> ModuleRepo
    SubmissionService --> AppRepo
    AuthService --> UserRepo

    ModuleRepo --> PostgreSQL
    AppRepo --> PostgreSQL
    UserRepo --> PostgreSQL

    AIService --> Gemini
    ExtractionService --> Gemini

    style API fill:#e1f5ff
    style Service fill:#fff4e1
    style Repository fill:#f0e1ff
    style DB fill:#e1ffe1
    style External fill:#ffe1e1
```

---

## 📁 Directory Structure

```mermaid
graph LR
    subgraph backend["backend/"]
        app["app/"]
        
        subgraph app_dir["app/"]
            main["main.py<br/><i>FastAPI app creation</i>"]
            
            api["api/"]
            core["core/"]
            db["db/"]
            repositories["repositories/"]
            schemas["schemas/"]
            services["services/"]
            utils["utils/"]
        end
        
        subgraph api_dir["api/"]
            routes["routes/"]
            deps["deps.py"]
            serializers["serializers/"]
            api_schemas["schemas/"]
        end
        
        subgraph routes_dir["routes/"]
            router["router.py"]
            modules_routes["modules.py"]
            submissions_routes["submissions.py"]
            ai_compare_routes["ai_compare.py"]
            extraction_routes["external_module_extraction.py"]
            translation_routes["system_translation.py"]
        end
        
        subgraph db_dir["db/"]
            models["models.py<br/><i>8 SQLAlchemy models</i>"]
            session["session.py"]
            init_db["init_db.py"]
            seed["seed_modules.py"]
        end
        
        subgraph services_dir["services/"]
            ai_svc["ai_service.py<br/><i>LangChain integration</i>"]
            extraction_svc["extraction_service.py"]
            module_svc["tum_module_service.py"]
            submission_svc["application_submission_service.py"]
            auth_svc["auth_service.py"]
        end
        
        subgraph repository_dir["repositories/"]
            module_repo["tum_modules_repository/"]
            app_repo["application_repository/"]
            user_repo["user_repository/"]
        end
    end
    
    style backend fill:#f9f9f9
    style app_dir fill:#e3f2fd
    style api_dir fill:#fff3e0
    style routes_dir fill:#e8f5e9
    style db_dir fill:#f3e5f5
    style services_dir fill:#fce4ec
    style repository_dir fill:#e0f2f1
```

---

## 🔄 Request Flow for AI Course Comparison

```mermaid
sequenceDiagram
    actor Student
    participant Frontend
    participant Router as FastAPI Router
    participant AICompare as ai_compare.py
    participant ModuleSvc as ModuleService
    participant AISvc as AIService
    participant LangChain
    participant Gemini as Google Gemini
    participant DB as PostgreSQL

    Student->>Frontend: Select TUM module + add external courses
    Student->>Frontend: Click "Evaluate with AI"
    
    Frontend->>Router: POST /api/ai/compare
    Note over Frontend,Router: {tum_module_id, external_modules,<br/>credit/grading translations}
    
    Router->>AICompare: compare_modules()
    AICompare->>ModuleSvc: get_module(tum_module_id)
    ModuleSvc->>DB: Query TumModule
    DB-->>ModuleSvc: TumModule record
    ModuleSvc-->>AICompare: TUM module data
    
    loop For each external module
        AICompare->>AISvc: extract_module_data(raw_text)
        AISvc->>LangChain: Create extraction chain
        LangChain->>Gemini: Invoke with structured prompt
        Note over LangChain,Gemini: Extract: title, credits,<br/>grade, description, topics
        Gemini-->>LangChain: Structured module data
        LangChain-->>AISvc: ModuleData object
        AISvc-->>AICompare: Extracted + calculations
    end
    
    AICompare->>AISvc: compare_module_data(extracted, reference)
    AISvc->>LangChain: Create comparison chain
    LangChain->>Gemini: Compare external vs TUM
    Note over LangChain,Gemini: Analyze similarity,<br/>gaps, workload, recommendation
    Gemini-->>LangChain: Evaluation
    LangChain-->>AISvc: Evaluation object
    AISvc-->>AICompare: Similarity score + analysis
    
    AICompare-->>Router: Evaluation JSON
    Router-->>Frontend: 200 OK + Evaluation
    Frontend-->>Student: Display AI recommendation
```

---

## 🗄️ Database Schema

```mermaid
erDiagram
    User ||--o| Student : extends
    User ||--o{ Application : submits
    Application ||--o| ApplicationDocument : contains
    Application ||--o{ ExternalModule : has
    Application ||--o{ RecognitionMapping : creates
    TumModule ||--o{ RecognitionMapping : maps_to
    RecognitionMapping ||--o{ CourseMapping : groups
    RecognitionMapping ||--o{ RecognitionMappingMessage : discusses
    ExternalModule ||--o{ CourseMapping : linked_via
    
    User {
        int id PK
        string first_name
        string last_name
        string email UK
        string password_hash
        string role "student/admin/professor"
        boolean is_active
        datetime created_at
    }
    
    Student {
        int student_id PK,FK
        string matriculation_number UK
    }
    
    Application {
        int id PK
        int student_id FK
        json personal_info
        json grade_transcript
        json grading_system
        json credit_system
        text additional_notes
        datetime created_at
        datetime updated_at
    }
    
    ApplicationDocument {
        int application_id PK,FK
        text grade_transcript_data
        text grading_system_data
        text credit_system_data
    }
    
    TumModule {
        string module_id PK
        string title_en
        string title_de
        decimal credits
        string level
        text content
        text intended_learning_outcomes
        text prerequisites
    }
    
    ExternalModule {
        int id PK
        int application_id FK
        string module_code
        string module_name
        string credits
        string grade
        text extracted_text
        text student_notes
        json document_upload
        datetime created_at
    }
    
    RecognitionMapping {
        int id PK
        int application_id FK
        string tum_module_id FK
        string status "Submitted/In Review/Accepted/Rejected"
        boolean finalized
        text notes
        json professor_submission
        json evaluation "AI analysis"
        datetime updated_at
    }
    
    CourseMapping {
        int id PK
        int recognition_mapping_id FK
        int external_module_id FK
    }
    
    RecognitionMappingMessage {
        int id PK
        int recognition_mapping_id FK
        string sender "student/admin/professor"
        text text
        json attachments
        datetime created_at
    }
```

---

## 🤖 AI Service Architecture

```mermaid
graph TB
    subgraph AIService["AIService (ai_service.py)"]
        Init["__init__<br/>Initialize ChatGoogleGenerativeAI"]
        
        subgraph Methods["Core Methods"]
            Extract["extract_module_data()<br/>Extract structured data from raw text"]
            Compare["compare_module_data()<br/>Compare external vs TUM module"]
            CreditTrans["translate_credit_system()<br/>Convert credit systems"]
            GradeTrans["translate_grading_system()<br/>Convert grading scales"]
            OCR["perform_visual_ocr()<br/>Extract text from images"]
        end
        
        subgraph Helpers["Helper Methods"]
            InvokeChain["_invoke_chain()<br/>Execute LangChain with error handling"]
            CheckLimit["_is_llm_limit_error()<br/>Detect rate limit errors"]
            ToJSON["_to_json_or_placeholder()<br/>Safe JSON serialization"]
            StudentMeta["_student_metadata()<br/>Format student input"]
        end
    end
    
    subgraph LangChain["LangChain Framework"]
        ChatPrompt["ChatPromptTemplate"]
        OutputParser["PydanticOutputParser"]
        Chain["LLMChain"]
    end
    
    subgraph Schemas["Pydantic Schemas"]
        ModuleData["ModuleData<br/>Extracted module info"]
        Evaluation["Evaluation<br/>Comparison results"]
        CreditSys["CreditSystemTranslation"]
        GradeSys["GradingSystemTranslation"]
    end
    
    Init --> Extract
    Init --> Compare
    Init --> CreditTrans
    Init --> GradeTrans
    Init --> OCR
    
    Extract --> InvokeChain
    Compare --> InvokeChain
    CreditTrans --> InvokeChain
    GradeTrans --> InvokeChain
    
    InvokeChain --> CheckLimit
    InvokeChain --> Chain
    
    Extract --> StudentMeta
    Extract --> ToJSON
    
    Chain --> ChatPrompt
    Chain --> OutputParser
    
    OutputParser --> ModuleData
    OutputParser --> Evaluation
    OutputParser --> CreditSys
    OutputParser --> GradeSys
    
    style AIService fill:#e3f2fd
    style Methods fill:#fff3e0
    style Helpers fill:#f3e5f5
    style LangChain fill:#e8f5e9
    style Schemas fill:#fce4ec
```

---

## 🛣️ Complete API Routes Map

```mermaid
graph LR
    subgraph FastAPI["FastAPI Application"]
        Main[main.py<br/>create_app]
        MainRouter[Main Router<br/>prefix: /api]
    end
    
    Main --> MainRouter
    
    subgraph Routes["API Routes"]
        ModulesRouter["Modules Router<br/>/modules"]
        SubmissionsRouter["Submissions Router<br/>/submissions"]
        AICompareRouter["AI Compare Router<br/>/ai/compare"]
        ExtractionRouter["Extraction Router<br/>/extract"]
        TranslationRouter["Translation Router<br/>/ai/system-translation"]
    end
    
    MainRouter --> ModulesRouter
    MainRouter --> SubmissionsRouter
    MainRouter --> AICompareRouter
    MainRouter --> ExtractionRouter
    MainRouter --> TranslationRouter
    
    subgraph ModulesEndpoints["Modules Endpoints"]
        GET_modules["GET /<br/>List all modules"]
        POST_modules["POST /<br/>Create module"]
    end
    
    subgraph SubmissionsEndpoints["Submissions Endpoints"]
        GET_subs["GET /<br/>List submissions"]
        POST_subs["POST /<br/>Create submission"]
        PATCH_subs["PATCH /:id/recognitions/:id<br/>Update recognition"]
    end
    
    subgraph AIEndpoints["AI Endpoints"]
        POST_compare["POST /<br/>Compare courses"]
        POST_extract["POST /<br/>Extract text"]
        POST_credit["POST /credit<br/>Translate credit system"]
        POST_grade["POST /grading<br/>Translate grading system"]
    end
    
    ModulesRouter --> GET_modules
    ModulesRouter --> POST_modules
    
    SubmissionsRouter --> GET_subs
    SubmissionsRouter --> POST_subs
    SubmissionsRouter --> PATCH_subs
    
    AICompareRouter --> POST_compare
    ExtractionRouter --> POST_extract
    TranslationRouter --> POST_credit
    TranslationRouter --> POST_grade
    
    style FastAPI fill:#e3f2fd
    style Routes fill:#fff3e0
    style ModulesEndpoints fill:#e8f5e9
    style SubmissionsEndpoints fill:#f3e5f5
    style AIEndpoints fill:#fce4ec
```

---

## 📊 Service Dependencies

```mermaid
graph TB
    subgraph Routes["Route Handlers"]
        ModulesRoute[modules.py]
        SubmissionsRoute[submissions.py]
        AICompareRoute[ai_compare.py]
        ExtractionRoute[external_module_extraction.py]
        TranslationRoute[system_translation.py]
    end
    
    subgraph Services["Services"]
        ModuleSvc[ModuleService]
        SubmissionSvc[SubmissionService]
        AISvc[AIService]
        ExtractSvc[ExtractionService]
        AuthSvc[AuthService]
    end
    
    subgraph Repos["Repositories"]
        ModuleRepo[TumModulesRepository]
        AppRepo[ApplicationRepository]
        UserRepo[UserRepository]
    end
    
    subgraph External["External Dependencies"]
        DB[(PostgreSQL)]
        Gemini[Google Gemini]
        LangChain[LangChain]
    end
    
    ModulesRoute --> ModuleSvc
    SubmissionsRoute --> SubmissionSvc
    AICompareRoute --> ModuleSvc
    AICompareRoute --> AISvc
    ExtractionRoute --> ExtractSvc
    TranslationRoute --> ExtractSvc
    TranslationRoute --> AISvc
    
    ModuleSvc --> ModuleRepo
    SubmissionSvc --> AppRepo
    AuthSvc --> UserRepo
    
    ModuleRepo --> DB
    AppRepo --> DB
    UserRepo --> DB
    
    AISvc --> LangChain
    LangChain --> Gemini
    ExtractSvc --> LangChain
    
    style Routes fill:#e3f2fd
    style Services fill:#fff3e0
    style Repos fill:#e8f5e9
    style External fill:#fce4ec
```

---

## 🔧 Technology Stack

| Layer | Technologies |
|-------|-------------|
| **Web Framework** | FastAPI |
| **ORM** | SQLAlchemy |
| **Database** | PostgreSQL |
| **AI Framework** | LangChain |
| **LLM Provider** | Google Gemini (Generative AI) |
| **Validation** | Pydantic |
| **Async Support** | asyncio, asynccontextmanager |
| **CORS** | FastAPI CORSMiddleware |

---

## 🔐 Configuration & Environment

The backend is configured via environment variables (`.env` file):

```bash
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/dbname

# AI Provider
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=gemini-1.5-flash

# Application
APP_NAME=Course Recognition Platform
API_PREFIX=/api
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

# Auth (if implemented)
JWT_SECRET_KEY=your_secret
```

Configuration is managed by `app/core/config.py` using Pydantic's `Settings`.

---

## 📝 Key Design Patterns

### 1. **Layered Architecture**
- **API Layer**: Route handlers, request/response serialization
- **Service Layer**: Business logic, orchestration
- **Repository Layer**: Data access abstraction
- **Data Layer**: SQLAlchemy models

### 2. **Dependency Injection**
FastAPI's `Depends()` injects services into route handlers:
```python
def list_modules(service: ModuleService = Depends(get_module_service)):
    return service.list_modules()
```

### 3. **Repository Pattern**
Repositories encapsulate database queries, keeping SQLAlchemy logic out of services.

### 4. **Error Handling**
- Custom exceptions: `ModuleExistsError`, `LLMLimitError`, `SubmissionNotFoundError`
- HTTP status codes: 404, 409, 422, 429
- Centralized validation error handler in `main.py`

### 5. **AI Service Abstraction**
`AIService` wraps LangChain complexity, providing clean interfaces:
- `extract_module_data()`: Raw text → Structured data
- `compare_module_data()`: Similarity analysis
- `translate_*_system()`: System conversions

---

## 🚀 Startup Flow

```mermaid
sequenceDiagram
    participant Main as main.py
    participant Lifespan
    participant InitDB as init_db.py
    participant DB as PostgreSQL
    participant FastAPI

    Main->>FastAPI: create_app()
    FastAPI->>Main: Register routes & middleware
    Main->>Lifespan: lifespan context
    
    Lifespan->>InitDB: init_db()
    InitDB->>DB: Create tables (if not exist)
    InitDB->>DB: Seed TUM modules (if empty)
    DB-->>InitDB: Ready
    InitDB-->>Lifespan: Database initialized
    
    Lifespan-->>FastAPI: App ready
    FastAPI->>FastAPI: Start Uvicorn server
    Note over FastAPI: Listening on port 8000
```

---

## 💡 Summary

The backend follows a **clean, layered architecture** with clear separation of concerns:

- **8 REST endpoints** for modules, submissions, and AI operations
- **6 services** handling business logic
- **3 repositories** for data access
- **8 database models** with proper relationships
- **LangChain + Gemini integration** for AI-powered course analysis
- **PostgreSQL** for persistent storage
- **FastAPI** for high-performance async API handling

All AI operations (extraction, comparison, translation) flow through the `AIService`, which uses LangChain to structure prompts and parse responses from Google's Gemini LLM.
