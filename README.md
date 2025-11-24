## Course Recognition Platform (React + FastAPI)

The project is now a structured monorepo with a Python REST backend (FastAPI + LangChain + PostgreSQL) and a React/Vite frontend. Business logic, AI analysis, and data persistence all live in the backend; the frontend only handles presentation.

### Repository Layout
- `backend/` – FastAPI app, LangChain/Gemini integration, SQLAlchemy models, and helper scripts.
- `frontend/` – React UI (Vite, TypeScript). Talks to the backend via REST.
- `docker-compose.yml` – Spins up PostgreSQL and the backend for local work.

### Quick Start with Docker
```bash
cp backend/env.example backend/.env  # fill in GEMINI key afterwards
docker compose up --build
```
The backend listens on `http://localhost:8000`, PostgreSQL on `5432`. Run the frontend separately (`cd frontend && npm install && npm run dev`), pointing `VITE_API_BASE_URL` to `http://localhost:8000`.

In a second terminal start the frontend:
   ```bash
   cd frontend
   npm install
   cp env.example .env  # adjust VITE_API_BASE_URL if backend differs
   npm run dev
   ```

### Key Backend Features
- **REST Modules API** – `GET/POST /api/modules` backed by PostgreSQL table (`module_no`, `credits`, `title`, `description`).
- **Submissions API** – `POST /api/submissions` stores personal info + recognition groups; `GET /api/submissions` for secretary dashboard; granular recognition updates via `PATCH /api/submissions/{id}/recognitions/{recognitionId}`.
- **LangChain AI services** – `POST /api/ai/compare` leverages LangChain + Gemini for similarity scoring; `POST /api/ai/extract` decodes uploaded course documents (PDF/text) and summarizes them through LangChain.
- **Configurable Providers** – AI provider/model/keys, DB URL, and CORS origins are managed via environment variables (prefixed with `ARIP_`).
