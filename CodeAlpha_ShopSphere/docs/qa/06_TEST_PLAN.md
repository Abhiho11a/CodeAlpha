# Verification procedure
1. Record the clean commit and existing reports. Run original Vitest and build. Reject remote database targets during QA. Keep local evidence ignored by Git.
2. Generate random accounts and a temporary loopback replica set. Seed baseline assets and manager only. Verify health before rendering a real browser. Use independent contexts for shoppers and staff. Define the smoke gate as E01 landing, search and authentication, E02 dashboard and E10 proxy and nested refresh.
3. Exercise browser controls and persisted checkout, inspect independent model reads, compare all displayed metrics and test stock races. Use non-destructive validation and authorization fixtures against the disposable API.
4. Measure a 1,000-record baseline. Limit synthetic pressure to two waves at each level with no traffic to hosted services. Record timings separately from UI tests. Test connectivity loss, stale writes and delayed responses.
5. Reproduce defects, preserve screenshots, logs and traces, fix the cause and rerun every suite. Require a conclusive regression before closing. Browser startup failures count as blocked.
6. Release only with mandatory workflows verified, builds successful and no open P0/P1. Report manual checks independently. The score is a judgement weighted by the requested rubric, not a statistical estimate.

## Replay
From the repository root run npm ci, npx playwright install --only-shell chromium firefox webkit, npm run lint, npm run build, npm run qa:perf, npm test and npm run qa:e2e. For JSON Vitest output use npm test -- --reporter=json --outputFile=qa-artifacts/reports/final-vitest.json. Use QA_TAG for a new evidence prefix before repeating. Logs append for a reused prefix. Playwright HTML and trace directories are regenerated. Inspect a trace locally using npx playwright show-trace followed by the file path. No videos were recorded.

Use npm run qa:e2e -- --project=chromium for the extended functional cases. The full command also runs E01 in Firefox and WebKit. Never substitute the subset for the complete regression.
