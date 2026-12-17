# Defect register
The initial eight cases reproduced on Windows headless Chrome against the isolated compiled application. Fixtures create one fresh account unless indicated. Paths below are relative to client/src or server/src. See tests/qa/regression.spec.js for executable steps. Private baseline traces are under qa-artifacts/traces/reproduce, screenshots under qa-artifacts/screenshots/reproduce-*.png and sanitized events under qa-artifacts/logs/reproduce.jsonl. The follow-up database case SM-09 appears below the browser results.

|ID · severity/priority · module|Preconditions and reproduction|Expected and observed impact|Cause, files and remedy|Evidence, network and state|
|---|---|---|---|---|
|SM-01 P1 session|Sign in, intercept logout with HTTP 500, click Sign out|Warn, protect the display and offer a retry. Instead the signed-in dashboard stayed visible with no warning.|main.jsx awaited logout without failure handling. Introduce pending and failed states and confirmed sign-out navigation.|logout.png, POST auth/logout 500, uncaught Error. Request intercepted before revocation.|
|SM-02 P2 cached history|Use two tabs with shared cookies. Open Weekly review in history, sign out in first tab and focus second.|Clear private UI. Cached history remained visible until reload. Server revocation independently passed.|main.jsx cleared one cache only. Notify same-origin tabs and revalidate restored pages.|other-tab.png, successful POST logout. Stale display without another database read.|
|SM-03 P1 room creation|Gate POST meetings and double-click Create meeting for Sprint review.|One intent should create one meeting. Two persisted records led to different invitations.|features/meetings/Start.jsx had no pending guard. routes/meetings.js generated independent codes. Guard and enforce a unique account-scoped request ID.|duplicate.png and create log, two POSTs and two matching MongoDB documents.|
|SM-04 P2 account lookup|Intercept auth/me with 500 then navigate to history.|Offer retry while withholding data. App redirected to login as though credentials were absent.|main.jsx ignored query errors. services/api.js discarded status. Distinguish 401 from transient errors.|auth-outage.png, GET 500. No database mutation.|
|SM-05 P2 board|Join, return 500 on first whiteboard read, restore network, try drawing.|Reload the snapshot. Revision stayed pending, canvas ignored input.|features/whiteboard/Board.jsx lacked retry when state was unset. Render an explicit retry and gate input until ready.|board.png, GET 500, no operation persisted.|
|SM-06 P2 creation contract|Submit an empty JSON array as an authenticated meeting creation.|Reject with 400 and no writes. Server returned 201 and created a meeting.|routes/meetings.js read only the title property. Parse the entire optional object.|array log, MongoDB count one, no browser exception.|
|SM-07 P3 files|Open the Files panel in a fresh room.|Show explicit empty state. Blank feed indistinguishable from loading.|features/files/Files.jsx mapped an initially empty array. Track initial load and failure separately.|files.png, GET files 200 and empty array.|
|SM-08 P3 profile|Submit a display name containing three spaces.|Identify display name as invalid. Generic message mentioned file size.|features/auth/Account.jsx relied on HTML required. utils/errors.js grouped upload and schema failures. Validate trimmed name and return field-specific feedback.|profile-validation.png, PATCH auth/me 400. No successful update.|

## Closure · 17 December 2026

The baseline rows preserve the initial findings. The following dispositions supersede their initial status. Each ID maps to the same named test in tests/qa/regression.spec.js and qa-artifacts/reports/final.json. See [07](07_E2E_TEST_CASES.md) for durations.

|ID|Final observation|Disposition|
|---|---|---|
|SM-01|Failure alert and retry returned to home without page exception|FIXED → RETESTED → CLOSED|
|SM-02|Second tab and Back navigation no longer showed cached meeting|FIXED → RETESTED → CLOSED|
|SM-03|One request and one record, with independent A06 replay coverage|FIXED → RETESTED → CLOSED|
|SM-04|Retry restored requested history|FIXED → RETESTED → CLOSED|
|SM-05|Board recovered after read failure|FIXED → RETESTED → CLOSED|
|SM-06|HTTP 400 and no meeting written|FIXED → RETESTED → CLOSED|
|SM-07|Empty files message visible|FIXED → RETESTED → CLOSED|
|SM-08|Invalid display name identified|FIXED → RETESTED → CLOSED|

## SM-09 · P0 · acknowledged records lost after database process failure

**Impact.** On the local standalone configuration, a user saw HTTP 200 for registration and 201 for a meeting. A database crash immediately afterward could erase both, preventing the user from resuming the session.

**Reproduction.** Run `npm test -- server/tests/recovery.test.js --reporter=verbose`. R04.1–3 each start a fresh disposable WiredTiger process and backend. Register a synthetic account, create Design review, immediately terminate only the fixture's database child after receiving the meeting, restart on the same data directory, count both collections and fetch history with the original session. The test does not flush before abrupt termination.

**Expected and observed.** Expect one account, one meeting and HTTP 200 with the original meeting ID. In the baseline, trials 1 and 3 returned zero accounts, zero meetings and 401. Trial 2 passed. The controlled flushed restart R01 passed throughout.

**Cause and repair.** The connection at server/src/config/db.js:16 used default write acknowledgement. A standalone server could respond before its journal committed. Requesting journal acknowledgement closes this interval in the tested configuration. No session code needed changing. This can add latency to writes.

**FIXED → RETESTED → CLOSED.** All three immediate failures of the database process preserved both records and the session in each of two post-fix runs. Compare qa-artifacts/logs/crash-before.log, crash-after.log and durability-test.log. This result covers a database process exit on the same disk. It cannot establish protection against loss of the disk itself.
