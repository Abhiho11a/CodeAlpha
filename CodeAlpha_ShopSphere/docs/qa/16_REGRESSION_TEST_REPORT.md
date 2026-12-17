# Regression and smoke results
Baseline commit 72ca250 had seven passing tests and a successful build. Added probes reproduced checkout, inventory, cross-tab, offline, accessibility and API defects. Mobile inspection and Vite interruption found two more. The first expanded Vitest run recorded 14/15. Final Vitest recorded 17/17 including the original seven. See 05 for regression evidence for every fix.

Final smoke results include a seeded home with eight featured cards, working login and registration, catalogue navigation and nested refresh, healthy API, database reads, static media and live staff dashboard. Final E02 independently reconciled 36 products, two customers, two orders, 17 low-stock items and ₹1,100 delivered revenue. E08 deliberately aborted an order response after persistence. That is the only final failed network event in the browser log. Anonymous session checks and expected negative tests produced 401 or 409 console entries. No uncaught page error or unexpected API 5xx reached a passing browser test.

Command | Exit | Local evidence under qa-artifacts
---|---:|---
npm ci | 0 | logs/ci.log
npm audit | 0 | logs/audit.log
npm run lint | 0 | logs/final-lint.log
npm run build | 0 | logs/final-build.log
npm run qa:perf | 0 | logs/final-perf.log and reports/final-perf.json
npm test -- --reporter=json --outputFile=qa-artifacts/reports/final-vitest.json | 0 | logs/final-tests.log and reports/final-vitest.json
npm run qa:e2e | 1 | logs/final.log, reports/final/index.html and reports/final.json

The last command recorded 11 successful tests and one WebKit startup failure. There were no automatic retries, skipped or flaky results. See logs/exit.log for final runner results. The Zod comment warnings in Rollup were non-fatal. No browser compatibility result was inferred from a compilation. CI has not run remotely.
