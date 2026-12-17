import { defineConfig } from "@playwright/test";
const tag = process.env.QA_TAG || "final";
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: /.*\.spec\.js/,
  workers: 1,
  timeout: 150000,
  expect: { timeout: 7500 },
  forbidOnly: true,
  retries: 0,
  outputDir: "qa-artifacts/traces/" + tag,
  reporter: [
    ["list"],
    ["html", { outputFolder: "qa-artifacts/reports/" + tag, open: "never" }],
    ["json", { outputFile: "qa-artifacts/reports/" + tag + ".json" }],
  ],
  use: {
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    actionTimeout: 8000,
  },
  projects: ["chromium", "firefox", "webkit"].map((name) => ({
    name,
    use: { browserName: name },
    testIgnore: name === "chromium" ? undefined : /extended\.spec\.js/,
  })),
});
