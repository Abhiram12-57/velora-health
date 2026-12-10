# Velora Health (prototype)

Velora is an early health-record organization and education prototype. Its first intended user is a patient preparing for a care conversation: keep reports together, ask a plain-language question, and review upcoming appointments.

**This repository is not a production healthcare service.** Do not enter real patient information. AI responses are not clinically validated and may be wrong. The project has not completed an independent security, privacy, or clinical review.

## Current product focus

The primary patient workflow is:

1. Sign in and review the health dashboard.
2. Add or review a health record.
3. Ask Velora an educational question, with saved records excluded unless the user opts in.
4. Review upcoming appointments and prepare questions for a clinician.

Doctor and administrator routes are present in the codebase. ABDM, research, wellness, body-map, and other exploratory modules are not part of this first workflow and are not represented as production-ready integrations.

## Stack

- Frontend: Next.js App Router, React, TypeScript, Tailwind CSS.
- Backend: FastAPI, SQLAlchemy, Alembic.
- Storage: SQLite for local development or PostgreSQL when configured.
- AI: server-side OpenAI or Gemini provider; API credentials must never be exposed to the browser.

## Run locally

Prerequisites: Node.js compatible with the installed Next.js version, Python 3.12+, and Git.

1. Configure the backend:

   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   Copy-Item .env.example .env
   ```

   Edit `backend/.env`: replace `SECRET_KEY` with a fresh random value. Set `AI_PROVIDER=openai` and add your API key only if you want to make billable OpenAI requests. Configure SMTP with a dedicated mail app password only if you need password-reset email. Never commit `.env`.

2. Initialize and start the backend:

   ```powershell
   alembic upgrade head
   uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```

3. In another terminal, configure and start the frontend:

   ```powershell
   cd frontend
   npm install
   Copy-Item .env.example .env.local
   npm run dev
   ```

   Open `http://localhost:3000`. The frontend backend URL in `.env.local` should point to the API at `http://127.0.0.1:8000`.

## Configuration and privacy

- Backend secrets belong in the untracked `backend/.env` or the deployment platform's secret manager.
- Do not place `OPENAI_API_KEY`, SMTP passwords, JWT secrets, or database credentials in frontend variables, screenshots, issues, or Git.
- Chat messages and recent turns are sent to the configured AI provider. Health records are sent only when the user opts in. Review the provider's data terms before enabling this with real data.
- Password-reset email requires valid SMTP configuration. An empty SMTP password in `.env.example` is intentional.
- Use fictional data for demos and development.

## Checks

```powershell
cd frontend
npm run build
npm test
npm run lint
```

```powershell
cd backend
python -m pytest
```

These commands are the project checks; passing a build alone does not establish that integrations, permissions, AI quality, or deployment are ready.

## Deployment status

Velora has not been deployed as a public service. Before any real-user pilot, the project still needs a verified deployment, persistent private document storage, tested email delivery, automated end-to-end checks, reviewed access controls, backup and recovery procedures, and security/privacy/clinical review. Do not use the current prototype for emergency care or clinical decisions.
