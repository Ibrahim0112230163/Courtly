import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./test",
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  reporter: "list",
  // Start disposable services so browser tests never change the developer's DB.
  webServer: [
    {
      command: "node src/index.js",
      cwd: "../server",
      url: "http://localhost:4000/api/health",
      reuseExistingServer: false,
      timeout: 60000,
      env: {
        NODE_ENV: "development",
        PORT: "4000",
        FRONTEND_URL: "http://localhost:3000",
        DATABASE_URL: "",
        PGLITE_PATH: ":memory:",
        JWT_SECRET: "browser-test-only-secret-at-least-32-characters",
        GOOGLE_CLIENT_ID: "",
        STRIPE_SECRET_KEY: "",
        STRIPE_WEBHOOK_SECRET: "",
        RESEND_API_KEY: "",
        EMAIL_FROM: "",
        SEED_DEMO: "true",
        DEMO_PASSWORD: "CourtlyDemo123!",
      },
    },
    {
      command: "node node_modules/next/dist/bin/next dev --port 3000",
      url: "http://localhost:3000",
      reuseExistingServer: false,
      timeout: 60000,
      env: { API_URL: "http://127.0.0.1:4000" },
    },
  ],
});
