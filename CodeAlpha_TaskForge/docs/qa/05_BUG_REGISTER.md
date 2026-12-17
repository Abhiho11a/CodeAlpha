# TaskForge issue register

Baseline on Windows, Chrome 159, production bundle and isolated replica sets. All examples assume fictional users with the role noted and fresh fixtures. Line references denote the initial snapshot. Test names point to replayable steps in tests/qa. Evidence is in qa-artifacts/reports and screenshots named by run and case. For UI-only defects no database write or server exception was expected. Network responses were normal unless specified.

|ID and priority|Trigger and expected result|Observed evidence and cause|Repair target and regression|
|---|---|---|---|
|TF01 P1 High · settings draft loss|Owner opens project settings, fills Project name with Unsaved winter draft. Manager adds Confirm dates in another session. Preserve input and prevent stale submission.|verifiedfaults-009. The original Website launch replaced the draft after a successful project GET. Project.jsx 120 keys the form by updatedAt, changed on all project writes.|Keep a stable editor, warn on newer revision and explicitly reload. Retest with a second browser.|
|TF02 P2 Medium · invitations crash|Set the test tab’s invite entry to incomplete JSON and open /invitations. Recover with a usable list.|verifiedfaults-015. Uncaught JSON parse error at position 1 and blank screen. App.jsx 471 parses unvalidated browser state.|Validate and discard corrupt storage. Check the next login destination too.|
|TF03 P2 Medium · membership identity|Compare GET /projects/:id/members with the corresponding membership read by userId. IDs must match.|baseapi api-313. HTTP 200 returned User._id as membership _id. server/projects.js 72–78 spreads a user over a membership. Stored rows are intact.|Join only display fields. Compare against persisted membership.|
|TF04 P2 Medium · stale success|Save profile Mira Q then submit three spaces. Display only the error.|verifiedfaults-006. PATCH /auth/me fails 400, Profile saved remains. App.jsx 513–538 keeps saved true.|Clear success when editing or retrying. Verify error and stored name.|
|TF05 P2 Medium · invalid board and task links|Open /projects/:id/board with ?task= followed by 24 zeros or ?board=bad. Explain unavailable target.|verifiedfaults-007/008. Valid project GET, unrelated default board with no feedback. Board.jsx 146–151 silently falls back.|Show explicit feedback, keep access to the project and provide a way back.|
|TF06 P2 Medium · false next page|Give signed-in owner exactly 50 notices. Open /notifications. Next should be disabled.|verifiedfaults-013. App.jsx 414–424 uses returned length even when no further record exists. Same control used for history.|Look ahead by one record. Exercise 50 and 51 records.|
|TF07 P3 Low · empty invitation state|Return an empty list from GET /invitations/me. Explain there are no invitations.|verifiedfaults-004. App.jsx 475–484 only displays generic instructions.|Render explicit empty state alongside help.|
|TF08 P2 Medium · visible count missing from accessible name|On dashboard with unread notices, inspect notification link. Its accessible name should include the visible number.|baseviews views-048 and other private pages. axe label-content-name-mismatch. App.jsx 258–261 supplies a constant label.|Include actual unread count and retest every private view.|
|TF09 P2 Medium · contrast|Inspect inactive project tabs and board counts at desktop. Target 4.5 to 1 for small text.|baseviews views-060/062. axe reported 4.34 to 1 for inactive tabs plus additional low-contrast elements. styles.css 11, 574, 705.|Darken secondary text, then scan all tabs again.|
|TF10 P2 Medium · chart resize overflow|Shrink analytics from 1440 to 360 pixels. Keep document width within viewport during resize.|baseviews views-069 measured 759 extra pixels on the first animation frame. A fresh mobile navigation passed. Analytics.jsx 15–28 chart children retain previous pixel width until resize notification.|Constrain chart rendering to its own responsive container while resizing. Retest rapid resize without suppressing document scrolling.|

**TF11 P2 Medium · empty writes advance revision.** As owner, send an empty JSON object to the project, column and task PATCH endpoints with the current revision. Each should reject empty edits with 400 and leave the revision unchanged. verifiedapi api-316 through 321 recorded 200 and increments 18 → 19 → 20 → 21. Empty partial schemas in server/projects.js 49 and server/work.js 26,101 allow the enclosing transaction to commit. Require a field and verify rollback for all three.

## Retest and closure

All eleven issues progressed from CONFIRMED to FIXED and RETESTED. Each row below was closed only after its corresponding release assertions passed. No database migration was needed.

|ID|Implemented change|Release evidence|State|
|---|---|---|---|
|TF01|Project.jsx keeps the draft mounted and shared.jsx blocks saving an older revision until explicit reload.|faults-009, stale form disabled, draft retained, discard restores server value|CLOSED|
|TF02|invitation.js validates the saved object before Auth.jsx and App.jsx consume it.|faults-015/016 and controls-004, including valid invitation after refresh|CLOSED|
|TF03|projects.js maps only name and avatar from users.|api-313 and journey-020|CLOSED|
|TF04|Profile resets confirmation on changes and submission.|faults-006|CLOSED|
|TF05|Board.jsx reports unavailable IDs and supplies a return action.|faults-007/008|CLOSED|
|TF06|reports.js reads one extra row. routes.js returns hasMore and both pages use it.|faults-013/014 and controls-005|CLOSED|
|TF07|App.jsx handles zero invitations explicitly.|faults-004|CLOSED|
|TF08|App.jsx includes unread count in link label.|views-048 and all private axe scans|CLOSED|
|TF09|styles.css darkens muted and tab text.|views-060/062/070|CLOSED|
|TF10|styles.css confines the Recharts container during resize.|views-069|CLOSED|
|TF11|validators.js parsePatch rejects zero fields before mutation can commit.|api-316–321, HTTP 400 and unchanged revision|CLOSED|

## Reproduction references

Run npm run build, then set QA_ONLY to faults, views or api and run npm run qa. The precise Playwright steps and JSON requests are retained in [faults.js](../../tests/qa/faults.js), [views.js](../../tests/qa/views.js) and [api.js](../../tests/qa/api.js). The following excerpts identify the inputs after fixture setup. Before-fix behavior is recorded in the baseline files.

```js
await p.getByLabel('Project name').fill('Unsaved winter draft')
// A second authenticated browser creates a card while this form is open.
await p.evaluate(() => sessionStorage.setItem('invite','{'))
await p.goto(base + '/invitations')
await p.goto(path + '/board?task=' + '0'.repeat(24))
await p.goto(path + '/board?board=bad')
await p.goto(path + '/analytics')
await p.setViewportSize({width:360,height:800})
// The API fixture sends {} with the correct project revision to each endpoint.
for (const i of [10,28,34]) await check(i,'empty patch',400,{})
```

## Test infrastructure notes

 The initial journey run had three harness failures from a label selector, an optimistic update race in the test and a fixed expected unread count. Rechecking against the unchanged app with a named control, commit response and independent database count gave 21 passes. Initial fault tests also had harness errors from automatic recovery, exact text with nested timestamps and a second tab opened from a single-page context. Corrected baseline is verifiedfaults. WebKit launch failure is tracked separately as an environment blocker.
