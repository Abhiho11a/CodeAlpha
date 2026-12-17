# SyncMeet QA audit
14 December 2026 · CodeAlpha_SyncMeet · Windows local run

## Decision

**Fix logout failure handling before release.** Failed sign-out left the browser in the signed-in dashboard with no actionable warning. Other confirmed issues include stale cross-tab history, duplicate creation, misleading redirects during outages and a stalled board. No critical issue was observed in the executed checks. The security coverage is limited and does not establish release security.

| Severity | Confirmed issues |
|---|---:|
| CRITICAL | 0 |
| HIGH | 1 |
| MEDIUM | 5 |
| LOW | 2 |

## Execution summary

| Suite | Checks | Passed | Failed |
|---|---:|---:|---:|
| Route crawl with strict console policy | 36 | 20 | 16 |
| HTTP contracts, conditions, sessions, roles and socket setup | 171 | 170 | 1 |
| Expired sessions via Supertest | 19 | 19 | 0 |
| Forms, collaboration, rapid input and moderation | 13 | 12 | 1 |
| HTTP failure, offline and empty-history simulations | 11 | 7 | 4 |
| Socket replacement, board, files, mobile limits and bundle markers | 10 | 8 | 2 |
| Additional guard, cross-tab and text checks | 16 | 14 | 2 |
| Existing Vitest suite | 9 | 9 | 0 |
| Existing four-browser Playwright workflow | 1 | 1 | 0 |
| **Total** | **286** | **260** | **26** |

Counts are individual audit observations plus repository test cases, not unique requirements. The four-browser workflow contains many assertions and counts once. ESLint passed separately. Ten failed expectations map to eight distinct issues. The other 16 failures come from the requested zero-console-error rule. All 36 document loads returned HTTP 200, rendered the intended view or redirect, had no horizontal overflow and produced no uncaught page exceptions or broken JS, CSS or image requests. On each viewport, six anonymous guard checks logged the expected 401 on GET /auth/me, and two invalid invitation cases logged the expected 404 on GET /meetings/code/:code. Chrome logged “Failed to load resource” for those API responses. They remain in the failure count. Changing valid API status codes just to silence the console would be inappropriate.

**Coverage** — 10/10 frontend patterns including the wildcard, 22/22 explicit HTTP endpoints with successful contract checks, 19/19 protected endpoints with anonymous, malformed, expired and revoked session cases. All six protected client routes were also exercised with anonymous requests, malformed cookies and simulated expired-session responses. Browser guard tests used the real login redirect. Expired API tests used the real cookie issuer under a test clock nine hours in the past, then restored the clock for verification. Malformed and revoked cookies were tested over HTTP. No real accounts were used.

### Environment and scope

- Node 24.19.0, npm 12.1.0, MongoDB 7.0.24, React 19, Vite 7, Express 5, Socket.IO 4, Vitest 4, Playwright 1.66 and installed headless Chrome. Desktop 1440 × 900 and mobile-sized 390 × 844 viewports. Browser media came from Chrome test devices with native WebRTC.
- Read-only bootstrap probes returned 200 from the existing Vite root and proxied health on localhost:5194 and direct API health on localhost:4094. Port 4180 was free. The audit served the existing compiled client and repository Express app with a fresh loopback database, random test keys, temporary disk storage, no STUN/TURN and no S3. Both / and /api/v1/health on 4180 returned 200. The temporary launcher ran the actual routers and Socket.IO handlers without the production cleanup interval. Startup logged “Audit listening”. Playwright reported a NO_COLOR/FORCE_COLOR warning.
- Source was not edited. The existing front-end artifact was exercised without rebuilding over it. The standalone test launcher, runners and generated media were temporary. No permanent test files were requested. The audit observations below are retained for review.
- Commands included npm.cmd run lint, npm.cmd test, node_modules/.bin/playwright.cmd test --config __codex_audit_tests__/reg.config.js and isolated Node runners for crawl, API, expiry, UI, faults, socket recovery and access. The existing layout spec was superseded by the two requested viewport sizes. One helper initially used a Playwright page-owned context for a second tab. The corrected run used browser.newContext(). Only its complete run is counted. The app was unchanged.
- An offline toggle alone initially left the same socket connected. A separate test closed the browser's actual test WebSocket, verified a different server socket ID, observed the peer return to connected and verified subsequent Unicode chat. This provides local reconnect evidence. It does not simulate all network outages.

## Route and workflow inventory

| Client path | Access | Tested interactions |
|---|---|---|
| / | Public | Landing and navigation render |
| /register | Public | Required fields, new account, session |
| /login | Public | Invalid and valid credentials, protected return path |
| /profile | Signed in | Name and color changes, reload, whitespace |
| /dashboard | Signed in | Create and join forms, history summary, logout |
| /history | Signed in | History, empty state, refresh, cross-tab logout |
| /create | Signed in | Optional title, double click, failure feedback |
| /join | Signed in | Invalid code and valid invitation link |
| /meet/:code | Signed in | Real code, invalid code, unknown 32-hex code, lobby, room and panels |
| * | Public | /unknown renders the page-not-found view with an SPA 200 |

Guard redirects go to /login with the attempted pathname. Account success uses that path or /dashboard. Meeting start and join navigate to /meet/:code. Leaving, removal and ending return to /dashboard. Successful sign-out returns to /. Host privileges are enforced inside meetings. No separate admin, search, filter or pagination interface exists. Session state uses an HttpOnly SameSite=Lax cookie, memory and React Router navigation state. No application localStorage or sessionStorage persistence was found.

### Backend inventory and observed successful status

Prefix /api/v1. M represents /meetings/:id with a 24-character lowercase hex ID. Writes require the configured Origin. Use JSON for bodies other than multipart upload. Account access uses the session cookie. Live requires socket admission. All 22 rows returned the expected status with checks for relevant response shapes, empty 204s or file contents. The framework additionally handles OPTIONS, implicit HEAD, static GET and SPA fallback. No explicit PUT handler exists.

| Method and path | Access | Request | Observed |
|---|---|---|---|
| GET /health | public | — | 200 ok |
| POST /auth/register | public | name, email, password | 200 profile + cookie |
| POST /auth/login | public | email, password | 200 profile + cookie |
| GET /auth/me | account | — | 200 profile + expiry |
| PATCH /auth/me | account | name, optional avatar | 200 profile |
| POST /auth/logout | account | {} | 204 |
| POST /meetings | account | optional title | 201 meeting |
| GET /meetings/me | account | — | 200 history array |
| GET /meetings/code/:code | account | invitation | 200 meeting |
| POST M/join | account | meetingCode | 200 preflight |
| POST M/leave | account | {} | 204 |
| GET M/participants | live | — | 200 roster |
| POST M/participants/:user/remove | host | {} | 200 meeting |
| PATCH M/settings | host | isLocked boolean | 200 meeting |
| POST M/end | host | {} | 200 ended meeting |
| GET M/ice-config | live | — | 200 ICE configuration |
| GET M/messages | live | — | 200 message array |
| GET M/whiteboard | live | — | 200 board |
| POST M/files | live | multipart file | 201 metadata |
| GET M/files | live | — | 200 file array |
| GET M/files/:fid/download | live | — | 200 original bytes |
| DELETE M/files/:fid | live host or uploader | — | 204 |

Registration and login use normalized email up to 254 characters and password length 8 characters through 72 UTF-8 bytes. Names allow 1–50 trimmed characters. Colors are iris, mint or rose. Titles allow 80 characters. The matrix exercised omitted and malformed bodies, type boundaries, negative and zero values, Unicode, duplicate account, unknown codes, bad IDs and missing resources where applicable. Bad meeting IDs returned 400. Unknown valid IDs returned 404 for resource lookups, 403 for live-only access and 204 for idempotent leave. No unexpected HTTP 500 was observed in the non-simulated matrix. The ledger distinguishes tests of a particular field from a full Cartesian product.

### Realtime and background inventory

- Socket.IO at /socket.io uses cookie and Origin. Room events are room:join, room:joined, room:leave, room:participant-joined, room:participant-left, room:participants, room:locked, room:unlocked, room:removed, room:ended and room:error. Four-user media, a fifth seat denial, duplicate admission, host lock/unlock, removal, end and disconnect were covered across the suites.
- webrtc:offer, webrtc:answer, webrtc:ice-candidate and the media:microphone-state, media:camera-state, media:screen-share-request, media:screen-share-started and media:screen-share-stopped flows use an in-memory room and targeted signalling. Browser tests checked remote tracks, device toggles, single-presenter controls, remote frames with camera disabled, restoration and capture cleanup. Device selectors used available test options. Clipboard copying used an in-memory clipboard substitute.
- chat:send and chat:message support deduplication, unread count and history. file:shared and file:deleted refresh private attachments. Actual uploads, downloads, deletion, round-trip byte equality and encrypted storage were covered. File quota defaults are 10 MiB per file and 50 MiB or 100 objects per room.
- whiteboard:operation, whiteboard:operation-accepted, whiteboard:cleared and whiteboard:snapshot cover revision ordering, simultaneous writes, clear epochs and late entry. Browser checks included pen, text prompt, color, width, eraser, export filename and accepted and cancelled clear dialogs.
- JWT expiry, socket heartbeat, a 60-second pending presentation timer, ten-minute cleanup and default 24-hour attachment retention were inventoried. Long-duration physical timers were not waited out.

## Prioritized issues

The snippets below run inside an isolated Playwright test. Use baseURL http://localhost:4180, a distinct test account and an authenticated page p unless specified. The helper button is (p, name) => p.getByRole('button', {name, exact:true}). The local test service is stopped after this audit. Restart an isolated instance for reproduction. Observed messages are included verbatim where useful. Silent UI failures produced no stack trace.

### SM-01 · HIGH · Failed sign-out leaves an active session without warning

**Location** — All signed-in pages, POST /api/v1/auth/logout. client/src/main.jsx:54–57 and client/src/services/api.js:4–15.

1. Sign in and load /dashboard.
2. Fail the logout request and click Sign out.

```js
p.on('pageerror', e => console.log(e.message))
await p.route('**/api/v1/auth/logout', r =>
  r.fulfill({status:500,json:{error:'QA service unavailable'}}))
await button(p,'Sign out').click()
```

3. Repeat in a fresh context with r.abort('internetdisconnected') instead of fulfill.

**Expected** — A clear warning that sign-out did not complete, a retry and protection for the currently displayed data. **Observed** — Browser pageerror “QA service unavailable” or “Failed to fetch”. The dashboard and history stayed visible with no alert. The intercepted request never reached revocation. A normal successful logout independently passed server revocation checks.

**Cause and fix** — The async click handler awaits the request without catching rejections. Cache clearing and navigation occur only on success. Catch failure, display an accessible explicit sign-out status with retry, suspend sensitive UI during the transition and confirm revocation before reporting success.

### SM-02 · MEDIUM · Another tab retains history after successful logout

**Location** — /history and global session state, client/src/main.jsx:24–39,54–57 and client/src/pages/Dashboard.jsx:10–12,42.

1. Use two pages in the same signed-in browser context and create a meeting called Guard.
2. Open /dashboard on p and /history on q, wait for Guard to render, then run the following.

```js
await button(p,'Sign out').click()
await p.waitForURL('http://localhost:4180/')
await q.bringToFront()
await q.waitForTimeout(1000)
console.log(await q.getByText('Guard',{exact:true}).isVisible())
await q.reload()
```

**Expected** — The second tab hides cached account data when the session ends. **Observed** — true on /history until reload, followed by /login. No new authorized server read was demonstrated. This is stale local display.

**Cause and fix** — The logout handler clears one query client. Session queries disable focus refresh and no cross-tab logout notification is installed. Broadcast successful logout using BroadcastChannel, clear other tabs' caches, close media and revalidate on focus.

### SM-03 · MEDIUM · Double-clicking creates duplicate meetings

**Location** — /create and the shared dashboard form, client/src/features/meetings/Start.jsx:11–19,36–38 and server/src/routes/meetings.js:20–32.

1. Sign in with a fresh account and go to /create.
2. Delay the actual request to mimic a slow round trip and double-click.

```js
await p.locator('main input').fill('Repeated meeting')
await p.route('**/api/v1/meetings', async r => {
  await new Promise(resolve => setTimeout(resolve,400))
  await r.continue()
})
await button(p,'Create meeting').dblclick()
await p.waitForURL('**/meet/*')
await p.waitForTimeout(1000)
const history = await p.evaluate(() =>
  fetch('/api/v1/meetings/me').then(r => r.json()))
console.log(history.filter(m => m.title === 'Repeated meeting').length)
```

**Expected** — One record per user intent. **Observed** — Two records. No exception.

**Cause and fix** — The form lacks an in-flight guard. Each POST generates a fresh meeting code. Disable while pending, guard synchronously and use an idempotency key per creation intent. Legitimate meetings can share titles.

### SM-04 · MEDIUM · Account service outages redirect valid users to login

**Location** — Protected routes, client/src/main.jsx:27–40.

1. Begin with a valid cookie. Before initial navigation install the following route.
2. Load the dashboard, then repeat with an aborted request.

```js
await p.route('**/api/v1/auth/me',r =>
  r.fulfill({status:500,json:{error:'QA service unavailable'}}))
await p.goto('/dashboard')
await p.waitForTimeout(750)
console.log(p.url(),await p.locator('main').innerText())
```

**Expected** — A recoverable service error, with protected content withheld. **Observed** — /login and “Sign in / Email / Password / Sign in / Create account” with no explanation for both 500 and offline. No uncaught exception.

**Cause and fix** — The guard considers only pending and user data. Preserve HTTP status in the API helper, handle 401 separately and show retry for transport or server failure.

### SM-05 · MEDIUM · Board stays uninitialized after initial snapshot failure

**Location** — /meet/:code, client/src/features/whiteboard/Board.jsx:46–62,137–145 and client/src/pages/Call.jsx:62–66.

1. Join an empty meeting with no prior board operation.
2. Intercept the first snapshot, dismiss the alert, restore the network and try drawing.

```js
await p.route('**/api/v1/meetings/*/whiteboard',r =>
  r.fulfill({status:500,json:{error:'QA board unavailable'}}))
await button(p,'Board').click()
await button(p,'Dismiss').click()
await p.unroute('**/api/v1/meetings/*/whiteboard')
await p.locator('canvas').click()
await p.waitForTimeout(800)
console.log(await p.locator('aside').innerText())
```

**Expected** — Retry or an explicit unavailable state. **Observed** — The initial alert worked. After dismissal the panel still read “Board / Clear / Revision …”. Input was ignored. Closing and reopening restored Revision 0. No uncaught exception.

**Cause and fix** — The initial fetch catches the error but leaves state.current unset. Pointer input exits early and nothing schedules another fetch without a new operation or remount. Add a retry action, explicit error state and disabled tools until ready.

### SM-06 · MEDIUM · Array body creates an unintended meeting

**Location** — POST /api/v1/meetings, server/src/routes/meetings.js:20–32.

1. Sign in and use an authenticated page with the configured Origin.
2. Send the following JSON array and inspect history.

```js
console.log(await p.evaluate(async () => {
  const r = await fetch('/api/v1/meetings',{
    method:'POST',headers:{'Content-Type':'application/json'},body:'[]'
  })
  return [r.status, (await r.json()).title]
}))
```

**Expected** — 400 for an array where an object is specified, with no write. **Observed** — HTTP 201. Missing title on the array selected the default title. This is distinct from an intentionally omitted optional title.

**Cause and fix** — The handler validates only req.body?.title and falls back to Instant meeting. Parse the entire body as a Zod object, supplying an empty object only for a deliberately absent body.

### SM-07 · LOW · Empty file panel gives no status

**Location** — /meet/:code Files, client/src/features/files/Files.jsx:6–18,52–53.

1. Join a new meeting without files.
2. Open Files and wait for its successful list response.

```js
const loaded=p.waitForResponse(r=>r.url().endsWith('/files') && r.status()===200)
await button(p,'Files').click()
await loaded
console.log(await p.locator('aside .feed').innerText())
```

**Expected** — A “No files shared yet” message after the request resolves. **Observed** — Empty string. The upload control remains functional. No exception.

**Cause and fix** — Initial, loading and successful empty states use the same empty array and map. Track loading and failure separately and render a status for an empty successful response.

### SM-08 · LOW · Invalid profile name reports a file-size error

**Location** — /profile, client/src/features/auth/Account.jsx:38,45–46,76, server/src/routes/auth.js:9 and server/src/utils/errors.js:9–13.

1. Sign in, open /profile and enter three spaces for the display name.
2. Submit and read the alert.

```js
await p.getByLabel('Display name').fill('   ')
await button(p,'Edit profile').click()
console.log(await p.getByRole('alert').innerText())
```

**Expected** — A field-specific instruction to enter a nonblank display name. **Observed** — “Invalid input or file exceeds limit”. The server correctly prevented the update.

**Cause and fix** — HTML required permits whitespace. The server trims it, rejects it and shares one generic response with upload failures. Trim and validate names in the form, and map field-specific validation errors separately from Multer errors.

## Security assurance and untested areas

- Verified standard session boundaries, host versus participant permissions, file ownership checks, removed and ended room denial, cross-room signalling isolation, rejected invalid Origin, ciphertext round trips and tag rejection. The four protected action denials in the raw matrix covered guest delete, lock, end and removal. The repository suite adds outsider checks. No test granted an actual external account access.
- A benign literal title containing angle brackets, quotes, ampersand and Japanese text survived creation and history as text. Static review found React text rendering, explicit Zod and filename checks and no direct application innerHTML or eval use. The compiled JS and CSS had none of the checked server key names, private key header or MongoDB SRV URL markers. Contract checks rejected unexpected top-level stack, passwordHash and storageKey fields. These were narrow checks. No guarantee of absence of secrets follows.
- Active injection and exploit probing against the running app were excluded. Script execution, operator injection, traversal attacks and exploitability are unassessed. The existing offline filename validator test ran. Use isolated component and validator fixtures with explicit expected output for additional defensive regression coverage.
- No route required OTP or paid credentials. S3, real TURN, TLS proxy, physical cameras, audio intelligibility, real OS share controls, multiple hardware choices and different networks remain unverified. Use private staging credentials and a disposable bucket for upload, retrieval, deletion and lifecycle checks. With two physical devices on separate networks, force relay mode on a staging TURN service, inspect the selected candidate pair, interrupt connectivity and verify media recovery and cleanup. Exercise browser and OS denial controls manually.
- The browser fault matrix covered session lookup, logout, meeting creation, history, invitation lookup and initial board load. It did not exhaust every endpoint under every fault. Timer-driven cleanup, rate-limit exhaustion, quota saturation, all file formats, real eight-hour waits and every possible field permutation were not tested. The UI crawl used valid sessions for public routes and additional guest checks on protected routes. Real browser copy permissions and export pixels were not verified. No production readiness claim is made.

## Detailed audit ledger

The following rows preserve each custom assertion. Dynamic fixture IDs and invitation codes are normalized. The existing 9 Vitest cases and 1 Playwright case are counted separately above.

### crawl

| Assertion | Result | Evidence |
|---|---|---|
| 1440 guest /profile | Fail | Document 200, overflow 0 px, rendered True 401 /api/v1/auth/me / Failed to load resource: the server responded with a status of 401 (Unauthorized) |
| 1440 guest /dashboard | Fail | Document 200, overflow 0 px, rendered True 401 /api/v1/auth/me / Failed to load resource: the server responded with a status of 401 (Unauthorized) |
| 1440 guest /create | Fail | Document 200, overflow 0 px, rendered True 401 /api/v1/auth/me / Failed to load resource: the server responded with a status of 401 (Unauthorized) |
| 1440 guest /join | Fail | Document 200, overflow 0 px, rendered True 401 /api/v1/auth/me / Failed to load resource: the server responded with a status of 401 (Unauthorized) |
| 1440 guest /history | Fail | Document 200, overflow 0 px, rendered True 401 /api/v1/auth/me / Failed to load resource: the server responded with a status of 401 (Unauthorized) |
| 1440 guest /meet/:code | Fail | Document 200, overflow 0 px, rendered True 401 /api/v1/auth/me / Failed to load resource: the server responded with a status of 401 (Unauthorized) |
| 1440 signed / | Pass | Document 200, overflow 0 px, rendered True  |
| 1440 signed /register | Pass | Document 200, overflow 0 px, rendered True  |
| 1440 signed /login | Pass | Document 200, overflow 0 px, rendered True  |
| 1440 signed /profile | Pass | Document 200, overflow 0 px, rendered True  |
| 1440 signed /dashboard | Pass | Document 200, overflow 0 px, rendered True  |
| 1440 signed /create | Pass | Document 200, overflow 0 px, rendered True  |
| 1440 signed /join | Pass | Document 200, overflow 0 px, rendered True  |
| 1440 signed /history | Pass | Document 200, overflow 0 px, rendered True  |
| 1440 signed /meet/:code | Pass | Document 200, overflow 0 px, rendered True  |
| 1440 signed /meet/invalid | Fail | Document 200, overflow 0 px, rendered True 404 /api/v1/meetings/code/invalid / Failed to load resource: the server responded with a status of 404 (Not Found) |
| 1440 signed /meet/:code | Fail | Document 200, overflow 0 px, rendered True 404 /api/v1/meetings/code/:code / Failed to load resource: the server responded with a status of 404 (Not Found) |
| 1440 signed /unknown | Pass | Document 200, overflow 0 px, rendered True  |
| 390 guest /profile | Fail | Document 200, overflow 0 px, rendered True 401 /api/v1/auth/me / Failed to load resource: the server responded with a status of 401 (Unauthorized) |
| 390 guest /dashboard | Fail | Document 200, overflow 0 px, rendered True 401 /api/v1/auth/me / Failed to load resource: the server responded with a status of 401 (Unauthorized) |
| 390 guest /create | Fail | Document 200, overflow 0 px, rendered True 401 /api/v1/auth/me / Failed to load resource: the server responded with a status of 401 (Unauthorized) |
| 390 guest /join | Fail | Document 200, overflow 0 px, rendered True 401 /api/v1/auth/me / Failed to load resource: the server responded with a status of 401 (Unauthorized) |
| 390 guest /history | Fail | Document 200, overflow 0 px, rendered True 401 /api/v1/auth/me / Failed to load resource: the server responded with a status of 401 (Unauthorized) |
| 390 guest /meet/:code | Fail | Document 200, overflow 0 px, rendered True 401 /api/v1/auth/me / Failed to load resource: the server responded with a status of 401 (Unauthorized) |
| 390 signed / | Pass | Document 200, overflow 0 px, rendered True  |
| 390 signed /register | Pass | Document 200, overflow 0 px, rendered True  |
| 390 signed /login | Pass | Document 200, overflow 0 px, rendered True  |
| 390 signed /profile | Pass | Document 200, overflow 0 px, rendered True  |
| 390 signed /dashboard | Pass | Document 200, overflow 0 px, rendered True  |
| 390 signed /create | Pass | Document 200, overflow 0 px, rendered True  |
| 390 signed /join | Pass | Document 200, overflow 0 px, rendered True  |
| 390 signed /history | Pass | Document 200, overflow 0 px, rendered True  |
| 390 signed /meet/:code | Pass | Document 200, overflow 0 px, rendered True  |
| 390 signed /meet/invalid | Fail | Document 200, overflow 0 px, rendered True 404 /api/v1/meetings/code/invalid / Failed to load resource: the server responded with a status of 404 (Not Found) |
| 390 signed /meet/:code | Fail | Document 200, overflow 0 px, rendered True 404 /api/v1/meetings/code/:code / Failed to load resource: the server responded with a status of 404 (Not Found) |
| 390 signed /unknown | Pass | Document 200, overflow 0 px, rendered True  |

### api

| Assertion | Result | Evidence |
|---|---|---|
| contract GET /health | Pass | Expected 200, got 200  |
| contract POST /auth/register | Pass | Expected 200, got 200  |
| contract POST /auth/login | Pass | Expected 200, got 200  |
| session flags | Pass | Expected , got  |
| contract GET /auth/me | Pass | Expected 200, got 200  |
| contract PATCH /auth/me | Pass | Expected 200, got 200  |
| contract POST /meetings | Pass | Expected 201, got 201  |
| contract GET /meetings/me | Pass | Expected 200, got 200  |
| contract GET /meetings/code/:code | Pass | Expected 200, got 200  |
| contract POST /meetings/:id/join | Pass | Expected 200, got 200  |
| socket join | Pass | Expected , got  |
| socket join | Pass | Expected , got  |
| contract GET /meetings/:id/participants | Pass | Expected 200, got 200  |
| contract GET /meetings/:id/ice-config | Pass | Expected 200, got 200  |
| contract GET /meetings/:id/messages | Pass | Expected 200, got 200  |
| contract GET /meetings/:id/whiteboard | Pass | Expected 200, got 200  |
| contract POST /meetings/:id/files | Pass | Expected 201, got 201  |
| contract GET /meetings/:id/files | Pass | Expected 200, got 200  |
| contract GET /meetings/:id/files/:id/download | Pass | Expected 200, got 200  |
| role DELETE /meetings/:id/files/:id | Pass | Expected 403, got 403 Access denied |
| contract DELETE /meetings/:id/files/:id | Pass | Expected 204, got 204  |
| role PATCH /meetings/:id/settings | Pass | Expected 403, got 403 Host only |
| role POST /meetings/:id/end | Pass | Expected 403, got 403 Host only |
| role POST /meetings/:id/participants/:id/remove | Pass | Expected 403, got 403 Host only |
| contract PATCH /meetings/:id/settings | Pass | Expected 200, got 200  |
| locked GET /meetings/code/:code | Pass | Expected 423, got 423 Meeting locked |
| unlock PATCH /meetings/:id/settings | Pass | Expected 200, got 200  |
| boundary name  PATCH /auth/me | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary name     PATCH /auth/me | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary name 0 PATCH /auth/me | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary name -1 PATCH /auth/me | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary name nnnnnn PATCH /auth/me | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| empty PATCH /auth/me | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| empty PATCH /auth/me | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary isLocked 0 PATCH /meetings/:id/settings | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary isLocked -1 PATCH /meetings/:id/settings | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary isLocked true PATCH /meetings/:id/settings | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary isLocked null PATCH /meetings/:id/settings | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| empty PATCH /meetings/:id/settings | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| empty PATCH /meetings/:id/settings | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary meetingCode 0 POST /meetings/:id/join | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary meetingCode -1 POST /meetings/:id/join | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary meetingCode null POST /meetings/:id/join | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| empty POST /meetings/:id/join | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| empty POST /meetings/:id/join | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary title 0 POST /meetings | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary title -1 POST /meetings | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary title tttttt POST /meetings | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| boundary title null POST /meetings | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| validation POST /auth/login | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| validation POST /auth/login | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| validation POST /auth/login | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| validation POST /auth/login | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| validation POST /auth/register | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| validation POST /auth/register | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| validation POST /auth/register | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| validation POST /auth/register | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| invalid credentials POST /auth/login | Pass | Expected 401, got 401 Invalid email or password |
| duplicate POST /auth/register | Pass | Expected 409, got 409 Already registered or duplicated request |
| password bytes POST /auth/register | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| empty upload POST /meetings/:id/files | Pass | Expected 400, got 400 Select a nonempty file |
| empty upload POST /meetings/:id/files | Pass | Expected 400, got 400 Select a nonempty file |
| title boundary POST /meetings | Pass | Expected 201, got 201  |
| optional title POST /meetings | Pass | Expected 201, got 201  |
| body shape POST /meetings | Fail | Expected 400, got 201  |
| unknown code GET /meetings/code/:code | Pass | Expected 404, got 404 Invalid meeting code |
| resource GET /meetings/:id/files/bad/download | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| resource DELETE /meetings/:id/files/bad | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| resource POST /meetings/:id/participants/bad/remove | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| resource GET /meetings/:id/files/:id/download | Pass | Expected 404, got 404 File expired or missing |
| resource DELETE /meetings/:id/files/:id | Pass | Expected 404, got 404 File expired or missing |
| resource POST /meetings/:id/participants/:id/remove | Pass | Expected 404, got 404 Unknown participant |
| contract POST /meetings/:id/participants/:id/remove | Pass | Expected 200, got 200  |
| removed POST /meetings/:id/join | Pass | Expected 403, got 403 Removed from meeting |
| contract POST /meetings/:id/leave | Pass | Expected 204, got 204  |
| contract POST /meetings/:id/end | Pass | Expected 200, got 200  |
| ended POST /meetings/:id/join | Pass | Expected 410, got 410 Meeting ended |
| contract POST /auth/logout | Pass | Expected 204, got 204  |
| anonymous GET /auth/me | Pass | Expected 401, got 401 Sign in to continue |
| malformed GET /auth/me | Pass | Expected 401, got 401 Sign in to continue |
| revoked GET /auth/me | Pass | Expected 401, got 401 Session expired |
| anonymous PATCH /auth/me | Pass | Expected 401, got 401 Sign in to continue |
| malformed PATCH /auth/me | Pass | Expected 401, got 401 Sign in to continue |
| revoked PATCH /auth/me | Pass | Expected 401, got 401 Session expired |
| malformed JSON PATCH /auth/me | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| anonymous POST /meetings | Pass | Expected 401, got 401 Sign in to continue |
| malformed POST /meetings | Pass | Expected 401, got 401 Sign in to continue |
| revoked POST /meetings | Pass | Expected 401, got 401 Session expired |
| malformed JSON POST /meetings | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| anonymous GET /meetings/me | Pass | Expected 401, got 401 Sign in to continue |
| malformed GET /meetings/me | Pass | Expected 401, got 401 Sign in to continue |
| revoked GET /meetings/me | Pass | Expected 401, got 401 Session expired |
| anonymous GET /meetings/code/:code | Pass | Expected 401, got 401 Sign in to continue |
| malformed GET /meetings/code/:code | Pass | Expected 401, got 401 Sign in to continue |
| revoked GET /meetings/code/:code | Pass | Expected 401, got 401 Session expired |
| anonymous POST /meetings/:id/join | Pass | Expected 401, got 401 Sign in to continue |
| malformed POST /meetings/:id/join | Pass | Expected 401, got 401 Sign in to continue |
| revoked POST /meetings/:id/join | Pass | Expected 401, got 401 Session expired |
| malformed JSON POST /meetings/:id/join | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| bad id POST /meetings/bad/join | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| absent id POST /meetings/:id/join | Pass | Expected 404, got 404 Invalid meeting code |
| anonymous GET /meetings/:id/participants | Pass | Expected 401, got 401 Sign in to continue |
| malformed GET /meetings/:id/participants | Pass | Expected 401, got 401 Sign in to continue |
| revoked GET /meetings/:id/participants | Pass | Expected 401, got 401 Session expired |
| bad id GET /meetings/bad/participants | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| absent id GET /meetings/:id/participants | Pass | Expected 403, got 403 Join the meeting first |
| anonymous GET /meetings/:id/ice-config | Pass | Expected 401, got 401 Sign in to continue |
| malformed GET /meetings/:id/ice-config | Pass | Expected 401, got 401 Sign in to continue |
| revoked GET /meetings/:id/ice-config | Pass | Expected 401, got 401 Session expired |
| bad id GET /meetings/bad/ice-config | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| absent id GET /meetings/:id/ice-config | Pass | Expected 403, got 403 Join the meeting first |
| anonymous GET /meetings/:id/messages | Pass | Expected 401, got 401 Sign in to continue |
| malformed GET /meetings/:id/messages | Pass | Expected 401, got 401 Sign in to continue |
| revoked GET /meetings/:id/messages | Pass | Expected 401, got 401 Session expired |
| bad id GET /meetings/bad/messages | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| absent id GET /meetings/:id/messages | Pass | Expected 403, got 403 Join the meeting first |
| anonymous GET /meetings/:id/whiteboard | Pass | Expected 401, got 401 Sign in to continue |
| malformed GET /meetings/:id/whiteboard | Pass | Expected 401, got 401 Sign in to continue |
| revoked GET /meetings/:id/whiteboard | Pass | Expected 401, got 401 Session expired |
| bad id GET /meetings/bad/whiteboard | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| absent id GET /meetings/:id/whiteboard | Pass | Expected 403, got 403 Join the meeting first |
| anonymous POST /meetings/:id/files | Pass | Expected 401, got 401 Sign in to continue |
| malformed POST /meetings/:id/files | Pass | Expected 401, got 401 Sign in to continue |
| revoked POST /meetings/:id/files | Pass | Expected 401, got 401 Session expired |
| malformed JSON POST /meetings/:id/files | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| bad id POST /meetings/bad/files | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| absent id POST /meetings/:id/files | Pass | Expected 403, got 403 Join the meeting first |
| anonymous GET /meetings/:id/files | Pass | Expected 401, got 401 Sign in to continue |
| malformed GET /meetings/:id/files | Pass | Expected 401, got 401 Sign in to continue |
| revoked GET /meetings/:id/files | Pass | Expected 401, got 401 Session expired |
| bad id GET /meetings/bad/files | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| absent id GET /meetings/:id/files | Pass | Expected 403, got 403 Join the meeting first |
| anonymous GET /meetings/:id/files/:id/download | Pass | Expected 401, got 401 Sign in to continue |
| malformed GET /meetings/:id/files/:id/download | Pass | Expected 401, got 401 Sign in to continue |
| revoked GET /meetings/:id/files/:id/download | Pass | Expected 401, got 401 Session expired |
| bad id GET /meetings/bad/files/:id/download | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| absent id GET /meetings/:id/files/:id/download | Pass | Expected 403, got 403 Join the meeting first |
| anonymous DELETE /meetings/:id/files/:id | Pass | Expected 401, got 401 Sign in to continue |
| malformed DELETE /meetings/:id/files/:id | Pass | Expected 401, got 401 Sign in to continue |
| revoked DELETE /meetings/:id/files/:id | Pass | Expected 401, got 401 Session expired |
| malformed JSON DELETE /meetings/:id/files/:id | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| bad id DELETE /meetings/bad/files/:id | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| absent id DELETE /meetings/:id/files/:id | Pass | Expected 403, got 403 Join the meeting first |
| anonymous PATCH /meetings/:id/settings | Pass | Expected 401, got 401 Sign in to continue |
| malformed PATCH /meetings/:id/settings | Pass | Expected 401, got 401 Sign in to continue |
| revoked PATCH /meetings/:id/settings | Pass | Expected 401, got 401 Session expired |
| malformed JSON PATCH /meetings/:id/settings | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| bad id PATCH /meetings/bad/settings | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| absent id PATCH /meetings/:id/settings | Pass | Expected 404, got 404 Invalid meeting |
| anonymous POST /meetings/:id/participants/:id/remove | Pass | Expected 401, got 401 Sign in to continue |
| malformed POST /meetings/:id/participants/:id/remove | Pass | Expected 401, got 401 Sign in to continue |
| revoked POST /meetings/:id/participants/:id/remove | Pass | Expected 401, got 401 Session expired |
| malformed JSON POST /meetings/:id/participants/:id/remove | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| bad id POST /meetings/bad/participants/:id/remove | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| absent id POST /meetings/:id/participants/:id/remove | Pass | Expected 404, got 404 Invalid meeting |
| anonymous POST /meetings/:id/leave | Pass | Expected 401, got 401 Sign in to continue |
| malformed POST /meetings/:id/leave | Pass | Expected 401, got 401 Sign in to continue |
| revoked POST /meetings/:id/leave | Pass | Expected 401, got 401 Session expired |
| malformed JSON POST /meetings/:id/leave | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| bad id POST /meetings/bad/leave | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| absent id POST /meetings/:id/leave | Pass | Expected 204, got 204  |
| anonymous POST /meetings/:id/end | Pass | Expected 401, got 401 Sign in to continue |
| malformed POST /meetings/:id/end | Pass | Expected 401, got 401 Sign in to continue |
| revoked POST /meetings/:id/end | Pass | Expected 401, got 401 Session expired |
| malformed JSON POST /meetings/:id/end | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| bad id POST /meetings/bad/end | Pass | Expected 400, got 400 Invalid input or file exceeds limit |
| absent id POST /meetings/:id/end | Pass | Expected 404, got 404 Invalid meeting |
| anonymous POST /auth/logout | Pass | Expected 401, got 401 Sign in to continue |
| malformed POST /auth/logout | Pass | Expected 401, got 401 Sign in to continue |
| revoked POST /auth/logout | Pass | Expected 401, got 401 Session expired |
| malformed JSON POST /auth/logout | Pass | Expected 400, got 400 Invalid input or file exceeds limit |

### expired

| Assertion | Result | Evidence |
|---|---|---|
| expired GET /auth/me | Pass | 401 |
| expired PATCH /auth/me | Pass | 401 |
| expired POST /meetings | Pass | 401 |
| expired GET /meetings/me | Pass | 401 |
| expired GET /meetings/code/:code | Pass | 401 |
| expired POST /meetings/:id/join | Pass | 401 |
| expired GET /meetings/:id/participants | Pass | 401 |
| expired GET /meetings/:id/ice-config | Pass | 401 |
| expired GET /meetings/:id/messages | Pass | 401 |
| expired GET /meetings/:id/whiteboard | Pass | 401 |
| expired POST /meetings/:id/files | Pass | 401 |
| expired GET /meetings/:id/files | Pass | 401 |
| expired GET /meetings/:id/files/:id/download | Pass | 401 |
| expired DELETE /meetings/:id/files/:id | Pass | 401 |
| expired PATCH /meetings/:id/settings | Pass | 401 |
| expired POST /meetings/:id/participants/:id/remove | Pass | 401 |
| expired POST /meetings/:id/leave | Pass | 401 |
| expired POST /meetings/:id/end | Pass | 401 |
| expired POST /auth/logout | Pass | 401 |

### ui

| Assertion | Result | Evidence |
|---|---|---|
| signup and browser constraints | Pass |  |
| profile persistence | Pass |  |
| session logout and invite return | Pass |  |
| double click | Fail | {"duplicates":2} |
| lobby copy and inputs | Pass |  |
| join by link and invalid input | Pass |  |
| host lock and unlock | Pass |  |
| draw text color thickness eraser export and clear | Pass |  |
| files upload delete | Pass |  |
| reconnect two browser contexts | Pass |  |
| remove and reject re-entry | Pass |  |
| end meeting | Pass |  |
| uncaught during functional UI | Pass | [] |

### access-final

| Assertion | Result | Evidence |
|---|---|---|
| malformed /dashboard | Pass |  |
| malformed /profile | Pass |  |
| malformed /history | Pass |  |
| malformed /create | Pass |  |
| malformed /join | Pass |  |
| malformed /meet/:code | Pass |  |
| expired response /dashboard | Pass |  |
| expired response /profile | Pass |  |
| expired response /history | Pass |  |
| expired response /create | Pass |  |
| expired response /join | Pass |  |
| expired response /meet/:code | Pass |  |
| history after logout in second tab | Fail | {"page":"/history","visible":true} |
| reload after logout | Pass |  |
| literal title roundtrip | Pass |  |
| whitespace name feedback | Fail | Invalid input or file exceeds limit |

### faults

| Assertion | Result | Evidence |
|---|---|---|
| 500 auth/me | Fail | /login Sign in Email Password Sign in Create account  |
| 500 meetings/me | Pass | /history Meeting history Dashboard QA service unavailable  |
| 500 meetings/code/* | Pass | /meet/:code QA service unavailable · Return  |
| 500 auth/logout | Fail | /dashboard Welcome, Test New meeting Create meeting Join meeting Join meeting Recent meetings View all Recovery Hosted by you · 12/14/2026, 11:45:57 PM 0 Created Open QA service unavailable |
| 500 meetings | Pass | /create New meeting QA service unavailable Create meeting  |
| disconnect auth/me | Fail | /login Sign in Email Password Sign in Create account  |
| disconnect meetings/me | Pass | /history Meeting history Dashboard Failed to fetch  |
| disconnect meetings/code/* | Pass | /meet/:code Failed to fetch · Return  |
| disconnect auth/logout | Fail | /dashboard Welcome, Test New meeting Create meeting Join meeting Join meeting Recent meetings View all Recovery Hosted by you · 12/14/2026, 11:45:57 PM 0 Created Open Failed to fetch |
| disconnect meetings | Pass | /create New meeting Failed to fetch Create meeting  |
| empty meetings/me | Pass | /history Meeting history Dashboard Meetings you host or attend will appear here.  |

### more

| Assertion | Result | Evidence |
|---|---|---|
| WebSocket replacement and media | Pass |  |
| chat after socket replacement | Pass |  |
| empty file list message | Fail |  |
| board failure feedback | Pass |  |
| board recovery without reopening | Fail | Board Clear Revision … |
| board reopen recovery | Pass |  |
| mobile max name | Pass | {"width":390,"scroll":390} |
| mobile max title history | Pass | {"width":390,"scroll":390} |
| client secret markers index-BxjOQ0ZM.js | Pass |  |
| client secret markers index-C2Kf5hKI.css | Pass |  |
