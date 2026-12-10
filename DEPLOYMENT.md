# Deployment guide

This repository provides production-oriented Docker images but does not deploy infrastructure.

## Build and run

```text
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up -d
```

Place a TLS-terminating reverse proxy in front of the containers. Keep backend port `8000` private and route public application traffic to the frontend on port `3000`.

## Health checks

- Frontend container: `GET /`.
- Frontend status placeholder: `GET /status`.
- Backend container: `GET /health`.

## Render prototype deployment

The repository includes a Render Blueprint at `render.yaml` for the Next.js frontend, FastAPI backend, managed PostgreSQL, and persistent document storage. It also runs Alembic migrations before a backend deployment.

The Blueprint selects paid compute, a paid database, and a persistent disk. Review the current total in Render before deploying; this file does not create or deploy any resources by itself. Render prompts for `OPENAI_API_KEY` and `SMTP_PASSWORD` during initial Blueprint setup. Enter those directly in Render's dashboard, never in this repository. The SMTP value must be a newly generated app password after the previously exposed one has been revoked.

For the prototype, use fictional information only. A successful deployment does not establish clinical, privacy, or security readiness.

Container health checks are defined in the Dockerfiles. Wire them to your platform's health monitoring when infrastructure is selected.

## Logging and monitoring

Use structured frontend and backend logs with a request ID propagated from the edge proxy through API requests. Do not log tokens, patient records, passwords, or other sensitive values. Future integrations may add Sentry-compatible error tracking, metrics collection, uptime probes, AI quality monitoring, and audit-log export.

## Release checklist

- Replace every environment placeholder and store secrets in a managed secret store.
- Run frontend lint, tests, and TypeScript validation; run backend pytest.
- Build images from a clean commit and scan them in the selected delivery platform.
- Configure TLS, CSP, HSTS, CORS, cookie flags, backups, monitoring, and alerts.
- Confirm migrations, rollback plan, retention policy, and privacy/compliance review.
