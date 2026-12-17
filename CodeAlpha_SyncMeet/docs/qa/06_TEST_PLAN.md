# Execution and resumption
Use Node 24 with npm. Start from the repository root. Use a clean checkout for npm ci. Install Playwright Chromium, Firefox and WebKit with their supported OS dependencies. On a local Windows workstation Chrome is the primary channel. CI uses Playwright Chromium. Supply an approved local mongod path if automatic acquisition is unavailable.

```powershell
npm.cmd ci
npm.cmd run setup
npx.cmd playwright install chromium firefox webkit
npm.cmd run lint
npm.cmd run build
npm.cmd test
npm.cmd run e2e
$env:QA_RUN = 'check-' + [guid]::NewGuid().ToString('N')
npm.cmd run qa
```

The extended config uses serial workers, explicit state assertions, 90-second test budgets and no automatic retry. A distinct QA_RUN retains each execution. Use --project chromium, permissions or load to investigate individual projects. Full acceptance includes firefox and webkit. The CI workflow installs all three engines. A GitHub run has not been observed.

**Order** — Verify isolation, health and baseline before remediation. Exercise registration via browser, meeting creation, live roles, WebRTC, drawing and files. Follow with API, database, concurrency and session checks. Use a separate load project to avoid polluting auth and rate-limit evidence. Compare the same assertions after repair. Use controlled HTTP interception only for failures and delayed submission. The backend and MongoDB remain real for ordinary operations. Screenshots supplement assertions.

**Data** — Generated UUID addresses under example.test and random per-account passwords. The older test suite uses fixed fictional records in a fresh process. Roles derive from creation and room membership. No synthetic admin, external identity or payment flow applies. The 40-record workload is setup via HTTP, separate from user-facing creation evidence.

**Stop conditions** — A fixture must own its Mongo instance. No load against a supplied host. Stop at state divergence or unexpected HTTP errors. Keep dashboard timings separate from WebRTC capacity. Never publish browser traces, private keys or synthetic session state.

**Local artifacts** — qa-artifacts/logs, screenshots, reports and traces. Open the latest HTML report with the Playwright show-report command against its report directory. Failure traces are stored only when generated. No video was recorded. Local artifacts are ignored by Git and will need regeneration in another checkout.
