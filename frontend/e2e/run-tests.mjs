import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const frontendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repositoryDirectory = path.resolve(frontendDirectory, "..");
const backendDirectory = path.join(repositoryDirectory, "backend");
const tempRoot = path.resolve(os.tmpdir());
const e2eDirectory = mkdtempSync(path.join(tempRoot, "velora-health-e2e-"));
const databasePath = path.join(e2eDirectory, "test.sqlite3");
const databaseUrl = `sqlite:///${databasePath.replaceAll("\\", "/")}`;
const testSecret = "only-for-isolated-velora-e2e-tests-not-for-deployment";
const windowsPython = path.join(backendDirectory, ".venv", "Scripts", "python.exe");
const unixPython = path.join(backendDirectory, ".venv", "bin", "python");
const pythonExecutable = process.env.VELORA_E2E_PYTHON ?? (existsSync(windowsPython) ? windowsPython : existsSync(unixPython) ? unixPython : "python");
const playwrightCli = path.join(frontendDirectory, "node_modules", "@playwright", "test", "cli.js");
const args = [playwrightCli, "test", "--config=e2e/playwright.config.ts", ...process.argv.slice(2)];
const testEnvironment = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  SECRET_KEY: testSecret,
  JWT_REFRESH_SECRET: testSecret,
  OPENAI_API_KEY: "",
  GEMINI_API_KEY: "",
  ABDM_ENABLED: "false",
  NEXT_DIST_DIR: `.next-e2e-${process.pid}`,
  VELORA_E2E_DIRECTORY: e2eDirectory,
};

let exitCode = 1;
try {
  const seed = spawnSync(pythonExecutable, [path.join(frontendDirectory, "e2e", "seed-roles.py")], {
    cwd: backendDirectory, env: testEnvironment, stdio: "inherit", windowsHide: true,
  });
  if (seed.error) throw seed.error;
  if (seed.status !== 0) throw new Error(`Isolated E2E role seeding failed (exit ${seed.status}).`);

  exitCode = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, {
      cwd: frontendDirectory,
      env: testEnvironment,
      stdio: "inherit",
      windowsHide: true,
    });
    child.once("error", reject);
    child.once("exit", (code, signal) => resolve(code ?? (signal ? 1 : 0)));
  });
} catch (error) {
  console.error("Could not prepare or run the isolated E2E environment:", error);
}

try {
  const target = path.resolve(e2eDirectory);
  const allowedPrefix = `${tempRoot}${path.sep}velora-health-e2e-`;
  if (!target.startsWith(allowedPrefix) || path.dirname(target) !== tempRoot) {
    throw new Error(`Refusing to clean E2E artifacts outside the unique OS temp directory: ${target}`);
  }
  if (existsSync(target)) {
    rmSync(target, { recursive: true, force: false, maxRetries: 8, retryDelay: 250 });
  }
  console.log(`Cleaned isolated E2E directory after Playwright exited: ${target}`);
} catch (error) {
  console.error(`Could not clean isolated E2E directory ${e2eDirectory}:`, error);
}

process.exitCode = exitCode;
