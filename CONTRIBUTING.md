# Contributing

## Workflow

1. Keep feature work inside its existing module boundary.
2. Reuse typed API clients, hooks, and shared components.
3. Do not commit secrets, `.env` files, generated output, or uploaded documents.
4. Add or update focused tests for UI and behavior changes.
5. Run the validation commands before opening a review.

## Quality checks

```text
cd frontend && npm run lint && npm test && npx tsc --noEmit
cd backend && pytest
```

Use TODO markers only for explicit future integration work and keep them actionable. Changes affecting security, health data, authentication, or deployment need an additional review.
