# Velora Health — AI-Powered Intelligent Digital Health Platform

![Domain](https://img.shields.io/badge/Domain-MedTech%20%7C%20Biotech%20%7C%20HealthTech-blue)
![Positioning](https://img.shields.io/badge/SIH%20Demo-Ready-brightgreen)
![License](https://img.shields.io/badge/License-MIT-green)

Velora Health is an intelligent digital health platform engineered to securely unify, organize, and analyze medical records, streamline doctor appointments, dispatch persistent notifications, and deliver AI-assisted, patient-friendly medical document explanations.

---

## 1. Project Title
**Velora Health — AI-Powered Intelligent Digital Health Platform**

---

## 2. Project Overview
Velora Health bridges the communication gap between patients and complex healthcare data. It provides an enterprise-grade digital health hub where patients securely store medical records, receive simplified AI explanations of complex lab results and medical reports, schedule doctor consultations, and track health notifications. Healthcare administrators and doctors benefit from centralized role-based controls and streamlined workflow tools.

---

## 3. Problem Statement
Medical information in contemporary healthcare is fragmented across paper records, scanned PDF reports, lab results, prescriptions, and disparate hospital portals:
- **Fragmentation**: Patients struggle to aggregate their personal medical histories in one place.
- **Complexity**: Medical jargon in diagnostic reports and lab values is difficult for patients to understand without clinical interpretation.
- **Management Friction**: Scheduling doctor appointments and keeping track of consultation histories often involves inefficient, manual processes.

---

## 4. Proposed Solution
Velora Health delivers a unified, secure digital platform that combines:
1. **Centralized Medical Record Vault**: Encrypted PDF and image document storage with metadata management.
2. **AI Document Understanding**: Automated extraction and simplified, patient-friendly AI insights powered by LLM integration.
3. **Smart Appointment Engine**: Real-time doctor availability checks and double-booking prevention.
4. **Persistent In-App Notifications**: Real-time alerts for booking status and system updates.
5. **Role-Based Healthcare Administration**: Dedicated administrative dashboards for user activation, role control, and system oversight.

---

## 5. Key Features
- **Secure Authentication & RBAC**: Patient, Doctor, and Admin role enforcement via JWT access tokens.
- **Medical Document Vault**: Secure file uploading, PDF text extraction (`pypdf`), validation, download, and patient-authorized deletion with disk cleanup.
- **AI Explanation Engine**: Modular AI provider architecture generating patient-oriented summaries without clinical fabrication.
- **Appointment Management**: Doctor availability slots, instant booking, double-booking prevention, cancellation, and historical tracking.
- **In-App User Notifications**: Personal, persistent notification center tracking read/unread statuses.
- **Admin Control Center**: Patient/Doctor user account activation/deactivation and system-wide appointment oversight.

---

## 6. AI-Powered Medical Document Analysis
Velora Health features a pluggable AI provider abstraction layer (`AIProvider`) supporting models like OpenAI's `gpt-4o-mini`:
- **Document Text Extraction**: Direct parsing of text content from uploaded PDF documents using `pypdf`.
- **Extensible Integration**: Designed with OCR integration paths for image-based reports and scans.
- **Graceful Degradation**: Clear configuration error handling when AI providers are unconfigured or unavailable.
- **Patient-Centric Explanations**: Formats complex diagnostic findings into accessible language while explicitly avoiding fake medical data or clinical hallucination.

---

## 7. Appointment Management
- **Slot Discovery**: Query active doctor availability by date and specialty.
- **Conflict Prevention**: Backend database locking and validation prevent double-booking of doctor time slots.
- **Lifecycle Tracking**: Full lifecycle management supporting booking, confirmation, completion, and cancellation.
- **Backend-For-Frontend (BFF) Integration**: Next.js API routes safely handle token authentication and proxy requests to backend FastAPI endpoints.

---

## 8. Notifications
- **Persistent Storage**: All notifications are recorded in PostgreSQL for user history retrieval.
- **Automatic Triggers**: System triggers notifications automatically upon appointment bookings and cancellations.
- **User Preference & State**: Full support for read/unread state updates and unread count badges.

---

## 9. Admin Management
- **User Governance**: View patient and doctor registries; toggle user activation states.
- **Appointment Supervision**: Inspect system-wide appointment details, statuses, and filter by doctor/patient/date.
- **Security Boundaries**: Protected by administrative JWT scopes preventing non-admin access.

---

## 10. Security & Privacy
- **Password Protection**: Passwords hashed using standard `bcrypt` before storage.
- **Token Authorization**: Protected API routes require valid JWT authorization headers.
- **Data Scoping**: Patient records are strictly authorized at the database level; patients can only access their own records.
- **Secrets Management**: Absolute zero hardcoding of API keys or secrets in source code; configuration is loaded entirely via environment variables.

## Password Reset Email Setup
The forgot-password flow sends a single-use link that expires after 15 minutes. To enable delivery, copy the SMTP settings from `backend/.env.example` into the untracked `backend/.env` file, then set `SMTP_PASSWORD` to an App Password for the sender mailbox (never the mailbox's regular password). For Gmail, the account owner must enable 2-Step Verification and create the App Password in Google Account security settings. Keep all SMTP credentials out of source control and restart the backend after changing them. Until valid SMTP credentials are configured and delivery is verified, reset emails are not available; the application will not print reset tokens to logs or the console.

---

## 11. System Architecture
```text
[ Patient / Doctor / Admin ]
             │
             ▼
┌──────────────────────────┐
│     Next.js Frontend     │ (TypeScript, Tailwind CSS, BFF Proxy)
└────────────┬─────────────┘
             │ HTTP / REST (JWT)
             ▼
┌──────────────────────────┐
│     FastAPI Backend      │ (Python 3.12, Pydantic, SQLAlchemy)
└──────┬─────────────┬─────┘
       │             │
       ▼             ▼
┌────────────┐ ┌────────────┐
│ PostgreSQL │ │ OpenAI API │ (AI Summaries & Document Analysis)
└────────────┘ └────────────┘
```

---

## 12. Technology Stack
### Frontend
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons & UI Components**: Lucide React, Radix UI primitives
- **Testing**: Vitest, React Testing Library

### Backend
- **Framework**: FastAPI
- **Language**: Python 3.12+
- **ORM & Database**: SQLAlchemy, PostgreSQL
- **Migrations**: Alembic
- **PDF Extraction**: `pypdf`
- **Testing**: Pytest

### AI & LLM
- **Provider**: OpenAI API (`gpt-4o-mini`) with pluggable AI abstraction layer

---

## 13. Project Structure
```text
velora-health/
├── backend/
│   ├── alembic/              # Database migration scripts
│   ├── app/
│   │   ├── api/              # FastAPI route controllers (auth, records, appointments, admin)
│   │   ├── core/             # Configuration, security, database session setup
│   │   ├── crud/             # Database CRUD operations
│   │   ├── models/           # SQLAlchemy database models
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   └── services/         # AI provider, PDF processing, notification services
│   ├── tests/                # Pytest unit and integration test suite
│   ├── alembic.ini           # Alembic configuration
│   ├── requirements.txt      # Python dependencies
│   └── .env.example          # Sample environment configuration
├── frontend/
│   ├── app/                  # Next.js App Router pages and BFF API routes (/api/*)
│   ├── components/           # React UI components (auth, dashboard, patient, admin)
│   ├── hooks/                # Custom React state & API hooks
│   ├── lib/                  # Client API methods, auth guards, AI client utilities
│   ├── types/                # TypeScript interfaces and type definitions
│   ├── tests/                # Vitest test suite
│   ├── package.json          # Frontend dependencies and scripts
│   └── .env.example          # Sample frontend environment configuration
├── .gitignore                # Root Git ignore configuration
└── README.md                 # Project documentation
```

---

## 14. Installation

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **Python**: v3.12 or higher
- **PostgreSQL**: v14.0 or higher

---

## 15. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv .venv
   # Windows (PowerShell):
   .\.venv\Scripts\Activate.ps1
   # Linux/macOS:
   source .venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy the environment template and configure settings:
   ```bash
   cp .env.example .env
   ```

---

## 16. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Copy the environment template:
   ```bash
   cp .env.example .env.local
   ```

---

## 17. PostgreSQL Setup
1. Ensure PostgreSQL is running on your local machine or server.
2. Create the target database (e.g., using `psql` or pgAdmin):
   ```sql
   CREATE DATABASE velora_health;
   ```
3. Update `DATABASE_URL` in `backend/.env` with your database credentials.

---

## 18. Environment Variables

### Backend (`backend/.env`)
```ini
# PostgreSQL Database Connection
DATABASE_URL=postgresql://your_user:your_password@localhost:5432/velora_health

# Security & JWT Configuration
SECRET_KEY=replace-with-a-long-random-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# CORS Allowed Origins (Comma-separated)
CORS_ORIGINS=http://localhost:3000

# AI Configuration
AI_PROVIDER=openai
OPENAI_API_KEY=your-openai-api-key-here
OPENAI_MODEL=gpt-4o-mini
```

Create an API key in the [OpenAI API keys dashboard](https://platform.openai.com/api-keys), place it in `backend/.env`, and restart the backend. Keep it server-side; do not put it in `frontend/.env.local` or commit it. Chat sends the message and recent chat turns to OpenAI. Saved health records are excluded unless the patient selects **Include my records**.

### Frontend (`frontend/.env.local`)
```ini
# Client-Visible Application Variables
NEXT_PUBLIC_APP_NAME=Velora Health
NEXT_PUBLIC_API_URL=http://localhost:3000/api

# Server-Only Backend API Location (Used by BFF proxy routes)
BACKEND_API_URL=http://127.0.0.1:8000
```
> **Note**: Never commit real credentials, passwords, or API keys to repository source control.

---

## 19. Alembic Database Migrations
Apply all database schema migrations to initialize tables and indexes:
```bash
cd backend
# With virtual environment activated:
alembic upgrade head
```

---

## 20. Running the Application

### 1. Start the Backend Server
```bash
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- Backend API Docs: `http://127.0.0.1:8000/docs`
- Health Check: `http://127.0.0.1:8000/health`

### 2. Start the Frontend Server
```bash
cd frontend
npm run dev
```
- Frontend Application: `http://localhost:3000`

---

## 21. Testing

### Run Backend Test Suite
```bash
cd backend
.\.venv\Scripts\Activate.ps1
python -m pytest -v
```

### Run Frontend Verification & Tests
```bash
cd frontend
# Run unit & component tests
npm test

# Run TypeScript type check
npx tsc --noEmit

# Run ESLint validation
npm run lint
```

---

## 22. Deployment

### Recommended Architecture
- **Frontend**: Deployed on Vercel / Netlify (Connecting to Next.js BFF API).
- **Backend**: Deployed on Render / Railway / AWS App Runner (FastAPI ASGI process).
- **Database**: Managed PostgreSQL (Supabase / Render Postgres / AWS RDS).

### Production Storage Notice
> **IMPORTANT**: Medical document uploads in local development store files in the backend `uploads/` directory. When deploying to ephemeral hosting platforms (such as Render, Railway, or Heroku), you **must** configure persistent block storage or integrate an object-storage provider (e.g., AWS S3, Cloudflare R2, or Supabase Storage) to ensure document persistence. Local disk storage is non-persistent across container restarts on ephemeral platforms.

---

## 23. AI Safety Disclaimer
> [!IMPORTANT]
> **AI Medical Information Disclaimer**:
> Velora Health utilizes Artificial Intelligence to parse medical text and generate simplified explanations for educational and informational purposes only. AI-generated insights do **not** constitute medical advice, clinical diagnosis, or treatment recommendations. Velora Health does not replace professional medical advice from qualified healthcare providers. Always consult a licensed physician or medical specialist regarding health conditions or treatment decisions.

---

## 24. SIH Positioning

- **Event**: Smart India Hackathon (SIH) Demonstration
- **Domain**: MedTech / Biotech / HealthTech
- **Project Positioning**: AI-Powered Intelligent Digital Health Platform
- **Impact Statement**: Velora Health tackles healthcare fragmentation by combining secure medical record storage, AI-assisted document clarity, intelligent appointment management, and administrative control into a single, scalable digital platform.

---

## 25. Future Scope
1. **Multi-Modal Prescription OCR**: Expanding document analysis to extract handwritten medical prescriptions using vision models.
2. **Ayushman Bharat Digital Mission (ABDM) Integration**: Seamless compliance with ABHA health IDs and FHIR interoperability standards.
3. **Real-time WebSockets**: Instant push notification updates for emergency appointment changes and doctor updates.
4. **Multi-Language Health Reports**: AI translation of medical report summaries into regional languages for improved healthcare accessibility.

