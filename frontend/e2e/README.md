# Browser E2E

Install the browser once after installing frontend dependencies, then run the isolated patient smoke suite:

```powershell
npx playwright install chromium
npm run test:e2e
```

The suite starts the backend and Next.js on dedicated local ports. Each run uses a unique SQLite database under the OS temporary directory; the backend and BFF both point to that isolated backend, never to `backend/.env`'s configured database. The runner creates synthetic ADMIN and RESEARCHER users and OCR/document fixtures in that test directory. Account passwords are hashed in the isolated database, and all browser sessions are created through the normal login UI. Patient registration/profile smoke, SIH26093 assessment regression, and SIH26046 CTMS workflows are separate Playwright tests.

The runner waits for Playwright and both configured web servers to exit before removing only its own unique temporary directory. Failed-test traces remain under `frontend/test-results`.

Playwright traces are retained under `frontend/test-results` only when a test fails. That directory is ignored by Git.
