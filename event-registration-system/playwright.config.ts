import { defineConfig } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const useInstalledEdge = process.platform === "win32" && fs.existsSync(edgePath);
const e2eDbPath = path.join(os.tmpdir(), "eventgrid-playwright-e2e.db");

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: {
    timeout: 10_000
  },
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:3009",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...(useInstalledEdge
      ? { launchOptions: { executablePath: edgePath } }
      : {})
  },
  webServer: {
    command: "npx next start -p 3009 -H 127.0.0.1",
    url: "http://127.0.0.1:3009",
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      PORT: "3009",
      LOCAL_DB_PATH: e2eDbPath,
      // Explicitly disable Supabase during local E2E runs so tests are deterministic.
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
      ORGANISER_EMAIL: "organiser@eventgrid.demo",
      ORGANISER_PASSWORD: process.env.E2E_ORGANISER_PASSWORD || "OrganiserPass!2026"
    }
  }
});
