import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/browser",
  use: { baseURL: "http://127.0.0.1:3196", browserName: "chromium" },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3196",
    url: "http://127.0.0.1:3196",
    env: { DEMO_MODE: "true" },
    timeout: 45_000,
  },
});
