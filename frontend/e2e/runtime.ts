import path from "node:path";
import { tmpdir } from "node:os";
import { existsSync, mkdirSync } from "node:fs";

const e2eDirectoryLocation = __dirname;
export const frontendDirectory = path.resolve(e2eDirectoryLocation, "..");
export const repositoryDirectory = path.resolve(frontendDirectory, "..");
export const backendDirectory = path.join(repositoryDirectory, "backend");
export const e2eDirectory = process.env.VELORA_E2E_DIRECTORY ?? path.join(tmpdir(), `velora-health-e2e-${process.pid}`);
mkdirSync(e2eDirectory, { recursive: true });
export const databasePath = path.join(e2eDirectory, "test.sqlite3");
export const databaseUrl = `sqlite:///${databasePath.replaceAll("\\", "/")}`;
export const testSecret = "only-for-isolated-velora-e2e-tests-not-for-deployment";

const windowsPython = path.join(backendDirectory, ".venv", "Scripts", "python.exe");
const unixPython = path.join(backendDirectory, ".venv", "bin", "python");
export const pythonExecutable = process.env.VELORA_E2E_PYTHON ??
  (existsSync(windowsPython) ? windowsPython : existsSync(unixPython) ? unixPython : "python");

export const backendEnvironment = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  SECRET_KEY: testSecret,
  JWT_REFRESH_SECRET: testSecret,
  OPENAI_API_KEY: "",
  GEMINI_API_KEY: "",
  ABDM_ENABLED: "false",
};
