# ARIP Backend System Documentation

**Academic Recognition Integration Platform**

---

## Executive Summary

ARIP (Academic Recognition Integration Platform) is an intelligent web application designed to streamline the course recognition process at the Technical University of Munich (TUM). The system leverages advanced AI techniques including **Hypothetical Document Embedding (HyDE)** for semantic search and **Large Language Models (LLMs)** for document analysis to help students match external university courses to equivalent TUM modules.

This document provides a comprehensive technical overview of the backend architecture, including system components, data flow, and the innovative AI-driven matching system.

---

## System Architecture

The following diagram illustrates the high-level architecture of the ARIP backend system:

```mermaid
graph TB
    subgraph Frontend["Frontend Application"]
        Student[Student View]
        Professor[Professor View]
        Admin[Admin View]
    end

    subgraph API["FastAPI Backend"]
        Router[API Router]
        Auth[Auth Routes]
        Modules[Module Routes]
        Submissions[Submission Routes]
        AICompare[AI Compare Routes]
        Extraction[Extraction Routes]
        Translation[Translation Routes]
    end

    subgraph Services["Business Logic Layer"]
        AIService[AI Service]
        SemanticSearch[Semantic Search Service]
        ExtractionSvc[Extraction Service]
        SubmissionSvc[Submission Service]
        AuthSvc[Auth Service]
        ModuleSvc[Module Service]
    end

    subgraph External["External Services"]
        Gemini[Google Gemini LLM]
        OpenAI[OpenAI Embeddings API]
    end

    subgraph VectorStore["In-Memory Vector Store"]
        VectorDB[(InMemoryVectorStore)]
    end

    subgraph Database["PostgreSQL Database"]
        Users[(Users)]
        Applications[(Applications)]
        TumModules[(TUM Modules)]
        ExternalMods[(External Modules)]
        Recognitions[(Recognition Mappings)]
    end

    Frontend --> Router
    Router --> Auth & Modules & Submissions & AICompare & Extraction & Translation
    
    Auth --> AuthSvc --> Users
    Modules --> ModuleSvc --> TumModules
    Submissions --> SubmissionSvc --> Applications & Recognitions
    AICompare --> AIService --> Gemini
    Extraction --> ExtractionSvc --> AIService
    Extraction --> SemanticSearch
    Translation --> AIService
    
    SemanticSearch --> AIService
    SemanticSearch --> OpenAI
    SemanticSearch --> VectorDB
    VectorDB -.-> TumModules
```

### Architecture Highlights

- **Layered Design**: Clear separation between API routes, business logic services, and data access
- **AI Integration**: Dual LLM architecture using Google Gemini for reasoning and OpenAI for embeddings
- **Vector Search**: In-memory vector store for fast semantic similarity matching
- **Stateless API**: RESTful design enabling horizontal scaling

---

## API Endpoints

The backend exposes the following REST API endpoints:

| Endpoint | Method | Description | Authentication |
|----------|--------|-------------|----------------|
| `/api/auth/login` | POST | Authenticate user and return JWT token | None |
| `/api/auth/register/student` | POST | Register new student account | None |
| `/api/modules` | GET | Retrieve all TUM modules from catalog | None |
| `/api/submissions` | GET | List all student submissions | Admin/Professor |
| `/api/submissions` | POST | Create new recognition application | None |
| `/api/submissions/my-submissions` | GET | Get current student's submissions | Student |
| `/api/ai/compare` | POST | AI-powered module comparison | None |
| `/api/ai/translate-grading` | POST | Translate foreign grading system | None |
| `/api/ai/translate-credits` | POST | Translate foreign credit system | None |
| `/api/extract/text` | POST | Extract text from uploaded PDF | None |
| `/api/ai/suggest` | POST | Get AI-powered module suggestions (HyDE) | None |

---

## Core Services

### AIService

The `AIService` is the central integration layer for all LLM operations, powered by **Google Gemini**.

**Responsibilities:**
- **Document Parsing**: Extract structured module data (title, credits, learning outcomes) from raw PDF text
- **Content Synthesis**: Generate synthesized representations for semantic search queries
- **Module Comparison**: Produce detailed evaluations comparing external modules to TUM equivalents
- **System Translation**: Convert foreign grading scales and credit systems to German/ECTS standards
- **Topic Extraction**: Identify overlapping academic topics between modules

**Key Methods:**

| Method | Purpose |
|--------|---------|
| `extract_module_data()` | Parse module information from raw text |
| `extract_content_and_outcomes()` | Synthesize content for HyDE query generation |
| `extract_common_topics()` | Find overlapping topics between modules |
| `compare_module_data()` | Generate AI evaluation comparing modules |
| `translate_grading_system()` | Convert foreign grades to German 1.0-5.0 scale |
| `translate_credit_system()` | Convert foreign credits to ECTS |

---

### SemanticSearchService (HyDE Implementation)

The `SemanticSearchService` implements **Hypothetical Document Embedding (HyDE)** for intelligent module matching. This is a semantic search approach, not traditional RAG.

#### What is HyDE?

HyDE (Hypothetical Document Embedding) is an advanced semantic search technique that improves retrieval quality by:

1. **Generating a "hypothetical" ideal document** from the user's query using an LLM
2. **Embedding this hypothetical document** rather than the raw query
3. **Searching** for real documents similar to this enriched embedding

This bridges the semantic gap between short, incomplete queries and rich document representations in the vector store.

#### How ARIP Implements HyDE

```mermaid
sequenceDiagram
    participant User as Student
    participant API as API Layer
    participant SS as SemanticSearchService
    participant AI as AIService
    participant LLM as Google Gemini
    participant Embed as OpenAI Embeddings
    participant VS as InMemoryVectorStore

    User->>API: Upload external module PDF
    API->>SS: find_matching_modules(texts)
    
    Note over SS,LLM: HyDE Step 1: Generate Hypothetical Document
    SS->>AI: extract_content_and_outcomes(raw_texts)
    AI->>LLM: Synthesize ideal academic content
    LLM-->>AI: Synthesized content + learning outcomes
    AI-->>SS: ContentAndOutcomes (hypothetical doc)
    
    Note over SS,VS: HyDE Step 2: Embed & Search
    SS->>Embed: Create embedding of hypothetical doc
    Embed-->>SS: Query embedding vector
    SS->>VS: similarity_search_with_score(query, k=3)
    VS-->>SS: Top-K similar TUM modules
    
    Note over SS,LLM: HyDE Step 3: Enhance Results
    SS->>AI: extract_common_topics(query, tum_modules)
    AI->>LLM: Identify overlapping academic topics
    LLM-->>AI: Topic mappings per module
    AI-->>SS: Common topics for each suggestion
    
    SS-->>API: ModuleSuggestion[] with topics
    API-->>User: Display ranked suggestions
```

#### Why HyDE?

| Challenge | Traditional Search | HyDE Solution |
|-----------|-------------------|---------------|
| **Query-Document Gap** | Short queries don't match verbose documents | LLM expands query into document-like representation |
| **Vocabulary Mismatch** | Different terms for same concepts | LLM normalizes academic terminology |
| **Incomplete Information** | Raw PDFs may have OCR errors or formatting issues | LLM synthesizes clean, structured content |
| **Cross-Language** | External modules may be in different languages | LLM translates and normalizes to English |

#### Vector Store Initialization

On application startup, the service:
1. Loads all TUM modules from the database
2. Formats each module as: `content\n{module_content}\n\nintended learning outcomes:\n{outcomes}`
3. Generates embeddings using OpenAI's `text-embedding-3-small` model
4. Stores embeddings in `InMemoryVectorStore` for fast cosine similarity search

---

### SubmissionService

Manages the complete lifecycle of recognition applications.

**Responsibilities:**
- Create new applications with external modules and recognition mappings
- Track application status (pending → approved/denied/needs-info)
- Handle professor/admin feedback and messaging
- Associate student accounts with their submissions

---

## Database Schema

The following entity-relationship diagram shows the database structure:

```mermaid
erDiagram
    User ||--o{ Application : submits
    Application ||--o{ ExternalModule : contains
    Application ||--o{ RecognitionMapping : has
    Application ||--|| ApplicationDocument : stores
    RecognitionMapping ||--o{ CourseMapping : groups
    RecognitionMapping ||--o{ RecognitionMappingMessage : has
    RecognitionMapping }o--|| TumModule : targets
    ExternalModule ||--o{ CourseMapping : mapped_via


    User {
        string id PK
        string first_name
        string last_name
        string email
        string password_hash
        string role
        string matriculation_number
        json modules_responsible_for
        boolean is_active
        datetime created_at
    }


    Application {
        int id PK
        string student_id FK
        json personal_info
        json grade_transcript
        json grading_system
        json credit_system
        text additional_notes
        datetime created_at
        datetime updated_at
    }


    ApplicationDocument {
        int application_id PK
        int application_id FK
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
        int total_hours
        string module_area
        string professor_name
        text content
        text intended_learning_outcomes
        text prerequisites
        text courses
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
        string status
        boolean finalized
        text notes
        json professor_submission
        json evaluation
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
        string sender
        text text
        json attachments
        datetime created_at
    }


```

---

## Complete Request Flow: Course Recognition

The following sequence diagram illustrates the complete user journey from PDF upload to submission:

```mermaid
sequenceDiagram
    actor S as Student
    participant FE as Frontend
    participant API as FastAPI
    participant EXT as ExtractionService
    participant AI as AIService
    participant SS as SemanticSearchService
    participant DB as PostgreSQL
    participant LLM as Google Gemini
    participant EMB as OpenAI Embeddings

    Note over S,DB: Phase 1: Document Upload & Text Extraction
    S->>FE: Upload PDF document
    FE->>API: POST /extract/text
    API->>EXT: extract_text(pdf_bytes)
    EXT->>AI: perform_visual_ocr(images)
    AI->>LLM: Extract text from document images
    LLM-->>AI: Extracted raw text
    AI-->>EXT: Cleaned text
    EXT-->>API: {raw_text}
    API-->>FE: Return extracted text
    FE-->>S: Display extracted content

    Note over S,DB: Phase 2: AI-Powered Module Suggestions (HyDE)
    S->>FE: Click "Get AI Suggestions"
    FE->>API: POST /ai/suggest {texts}
    API->>SS: find_matching_modules(texts)
    SS->>AI: extract_content_and_outcomes(texts)
    AI->>LLM: Generate hypothetical document
    LLM-->>AI: Synthesized content + outcomes
    SS->>EMB: Create embedding
    EMB-->>SS: Query vector
    SS->>SS: Vector similarity search (top-3)
    SS->>AI: extract_common_topics()
    AI->>LLM: Find overlapping topics
    LLM-->>AI: Topic mappings
    SS-->>API: ModuleSuggestion[]
    API-->>FE: Return suggestions
    FE-->>S: Display ranked modules with topics

    Note over S,DB: Phase 3: Module Comparison & Evaluation
    S->>FE: Select TUM module
    FE->>API: POST /ai/compare
    API->>AI: extract_module_data() for each external module
    AI->>LLM: Parse structured data
    LLM-->>AI: ModuleData[]
    API->>AI: compare_module_data(external, tum)
    AI->>LLM: Generate detailed evaluation
    LLM-->>AI: Evaluation with recommendation
    API-->>FE: {evaluation, recommendation, grade}
    FE-->>S: Display AI analysis

    Note over S,DB: Phase 4: Submission
    S->>FE: Submit application
    FE->>API: POST /submissions
    API->>DB: Create Application
    API->>DB: Create ExternalModules
    API->>DB: Create RecognitionMappings
    API->>DB: Store ApplicationDocument
    DB-->>API: Complete record
    API-->>FE: SubmissionRead
    FE-->>S: Confirmation with tracking ID
```

---

## Configuration

The backend is configured via environment variables:

| Variable | Description | Required |
|----------|-------------|----------|
| `GEMINI_API_KEY` | Google Gemini API key for LLM operations | Yes |
| `OPENAI_API_KEY` | OpenAI API key for embeddings | Yes |
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `JWT_SECRET` | Secret key for JWT token signing | Yes |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins | Yes |
| `GEMINI_MODEL` | Gemini model name (default: gemini-1.5-flash) | No |
| `API_PREFIX` | API route prefix (default: /api) | No |

---

## Deployment Architecture

```mermaid
graph LR
    subgraph Docker["Docker Compose"]
        Backend[Backend Container<br/>FastAPI + Uvicorn]
        DB[PostgreSQL Container]
    end
    
    subgraph Cloud["Cloud Services"]
        Gemini[Google Gemini API]
        OpenAI[OpenAI API]
    end
    
    Client[Web Browser] --> Backend
    Backend --> DB
    Backend --> Gemini
    Backend --> OpenAI
```

### Startup Sequence

1. **Database Initialization**
   - Create tables via SQLAlchemy ORM
   - Seed TUM modules from `modules_bsc.json` and `modules_msc.json`
   - Seed admin and professor accounts from `professor_accounts.json`

2. **Vector Store Initialization**
   - Load all TUM modules from database
   - Generate embeddings for each module
   - Store in `InMemoryVectorStore`

3. **Server Start**
   - Launch Uvicorn ASGI server
   - Begin accepting HTTP requests

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| **Web Framework** | FastAPI (Python 3.11) |
| **Database** | PostgreSQL 16 |
| **ORM** | SQLAlchemy 2.0 |
| **Authentication** | JWT (python-jose) |
| **LLM Integration** | LangChain + Google Gemini |
| **Embeddings** | OpenAI text-embedding-3-small |
| **Vector Store** | LangChain InMemoryVectorStore |
| **Containerization** | Docker + Docker Compose |
| **API Documentation** | OpenAPI (auto-generated) |

---

## Conclusion

The ARIP backend represents a modern, AI-first approach to academic administration. By combining semantic search with HyDE, structured LLM prompting, and a clean service-oriented architecture, the system provides intelligent module matching that significantly reduces the manual effort required for course recognition decisions.

The separation of concerns between the API layer, business services, and data access enables maintainability and future extensibility, while the use of industry-standard technologies ensures reliability and scalability.
