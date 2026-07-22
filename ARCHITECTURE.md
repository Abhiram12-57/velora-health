# Architecture

```text
frontend/                 Next.js application
├── app/                  Routes, loading/error/404 boundaries
├── components/           Reusable feature and shared UI
├── hooks/                Typed client data hooks
├── lib/api/              API contracts and placeholder clients
└── types/                Shared TypeScript models

backend/                  FastAPI application
├── app/api/              Route handlers
├── app/services/         Domain services
├── app/models/           SQLAlchemy models
├── app/schemas/          Pydantic request/response models
└── tests/                pytest coverage
```

## Runtime flow

```text
Route → reusable component → hook → typed API client → BFF/API (future connection)
                                                        │
                                                        ▼
                                                FastAPI → database
```

Frontend modules use strict TypeScript interfaces, reusable loading/empty/error states, and semantic controls. The API and admin foundations intentionally return placeholder data where integrations are not yet available.
