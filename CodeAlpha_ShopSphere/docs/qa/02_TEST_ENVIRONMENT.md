# Isolated verification
Windows, Node 24.19.0 and npm 12.1.0. Run from the root with npm ci, npx playwright install --only-shell chromium firefox webkit, npm test, npm run build and npm run qa:e2e. Requires the MongoDB binary and browser caches or network for first setup. Only use local synthetic data.

Playwright launches Express on an OS-assigned loopback port alongside the production SPA bundle and fallback. Its worker creates a fresh MongoDB 8.0.12 WiredTiger replica set, random database, signing secret and staff credentials. No .env is loaded. The selected origin and database ports appear in the evidence. Vitest uses its own temporary replica sets. Only the owned instances are stopped. No drop or cleanup against configured databases.

Local-only qa-artifacts includes reports, logs, screenshots and failure outputs. Traces and HTML debugging output may include synthetic sessions. Keep them private. No arbitrary sleeps or retries. Re-run failed tests after diagnosing the cause.
