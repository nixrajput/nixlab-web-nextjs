import { defineConfig, devices } from "@playwright/test";

const url = "http://localhost:4320";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: { ...devices["Desktop Chrome"], channel: "chrome", baseURL: url, trace: "on-first-retry" },
  webServer: {
    command: "pnpm start -p 4320",
    // Only e2e/no-mail.mjs answers this. If it is not active, the run stops here.
    url: `${url}/no-mail-check`,
    // Always its own server with dummy settings, so a real key can never be in use here.
    reuseExistingServer: false,
    env: {
      NODE_OPTIONS: "--import ./e2e/no-mail.mjs",
      RESEND_API_KEY: "dummy",
      CONTACT_FROM: "site@example.test",
      CONTACT_CC: "copy@example.test",
    },
  },
});
