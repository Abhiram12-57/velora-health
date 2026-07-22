# Velora Health

Velora Health is a full-stack healthcare management foundation with a Next.js frontend and FastAPI backend. The current implementation provides reusable, typed UI foundations and placeholder-ready integrations.

## Architecture

```text
Browser
  │ HTTPS
  ▼
Next.js frontend ──► FastAPI API ──► Database (deployment-provided)
                       │
                       └──────────► Future AI provider
```

## Tech stack

- Next.js, React, TypeScript, Tailwind CSS, Vitest
- FastAPI, SQLAlchemy, Pydantic, pytest
- Docker and GitHub Actions

## Getting started

1. Copy `frontend/.env.example` to `frontend/.env.local`.
2. Copy `backend/.env.example` to `backend/.env` and replace all placeholder secrets.
3. Start the frontend with `cd frontend && npm install && npm run dev`.
4. Start the backend with `cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload`.

## Testing

```text
cd frontend && npm run lint && npm test && npx tsc --noEmit
cd backend && pytest
```

See [DEPLOYMENT.md](DEPLOYMENT.md), [ARCHITECTURE.md](ARCHITECTURE.md), [SECURITY.md](SECURITY.md), and [CONTRIBUTING.md](CONTRIBUTING.md) for operational guidance.

## Roadmap

- Connect placeholder frontend APIs to production services.
- Add external error tracking, metrics, uptime checks, and managed database operations.
- Complete infrastructure, secret-management, and compliance reviews before production launch.
