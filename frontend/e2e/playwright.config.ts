import { defineConfig } from "@playwright/test";
import { backendDirectory, backendEnvironment, databaseUrl, frontendDirectory, pythonExecutable, testSecret } from "./runtime";

const baseURL = "http://127.0.0.1:3101";
const backendURL = "http://127.0.0.1:8101";

export default defineConfig({
  testDir: ".",
  testMatch: ["patient-smoke.spec.ts", "patient-flow.spec.ts", "dashboard-ui.spec.ts", "ctms-flow.spec.ts", "ctms-security-lifecycle.spec.ts"],
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  outputDir: `${frontendDirectory}/test-results`,
  use: {
    baseURL,
    browserName: "chromium",
    headless: true,
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: `"${pythonExecutable}" -c "from app.main import app; from app.db.database import Base, engine; Base.metadata.create_all(bind=engine); import uvicorn; uvicorn.run(app, host='127.0.0.1', port=8101)"`,
      cwd: backendDirectory,
      url: `${backendURL}/health`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: backendEnvironment,
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3101",
      cwd: frontendDirectory,
      url: baseURL,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        ...process.env,
        NEXT_DIST_DIR: process.env.NEXT_DIST_DIR ?? ".next-e2e",
        BACKEND_API_URL: backendURL,
        NEXT_PUBLIC_API_URL: `${baseURL}/api`,
        SECRET_KEY: testSecret,
        DATABASE_URL: databaseUrl,
        OPENAI_API_KEY: "",
        GEMINI_API_KEY: "",
      },
    },
  ],
});
