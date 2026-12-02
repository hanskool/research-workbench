import { defineConfig } from "@playwright/test";
import { WORKBENCH_TOOLS } from "./src/appEdition.js";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Always use a new data directory and a dedicated server, never the live library.
const dataDir = mkdtempSync(join(tmpdir(), "research-workbench-ui-"));
export default defineConfig({
  testDir: "./tests",
  testIgnore: WORKBENCH_TOOLS ? [] : ["**/design-system.spec.js", "**/research-start.spec.js"],
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:8736",
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
      : {},
  },
  webServer: [{
    command: `python3 ../local_server.py --port 8736 --data-dir '${dataDir}'`,
    url: "http://127.0.0.1:8736",
    reuseExistingServer: false,
    timeout: 15000,
  }, ...(process.env.AGENTATION_TEST_MODE === "feedback" ? [{
    command: "node node_modules/agentation-mcp/dist/cli.js server --host 127.0.0.1 --port 4748",
    env: { AGENTATION_STORE: "memory", AGENTATION_CORS_ORIGINS: "http://127.0.0.1:8736" },
    url: "http://127.0.0.1:4748/health",
    reuseExistingServer: false,
    timeout: 15000,
  }] : [])],
});
