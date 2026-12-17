# HTTP verification
The 22 explicit method/path pairs below are relative to /api/v1, with M = /meetings/:id. A03 checked anonymous denial on every protected method (19) and invalid meeting IDs for all ID-scoped routes. A02 checked session expiry, malformed session, bad JSON, types, limits, content and origin headers. The matrix is endpoint-specific, not every permutation on every method.

|Method and path|Successful evidence|Negative, boundary or state check|
|---|---|---|
|GET /health|200 A01 + worker bootstrap|D01 direct HTTP 403 in production mode|
|POST /auth/register|200 A01, C01|409 racing case variants, 400 invalid or weak, 429 repeated empty forms|
|POST /auth/login|200 A02 and browser re-login|401 unknown and incorrect, I08 wrong Origin 403|
|GET /auth/me|200 A01|401 expired, malformed and after logout|
|PATCH /auth/me|200 A01 and C01 persisted name and avatar|400 missing, whitespace, number and length 51|
|POST /auth/logout|204 A04|Revoked token 401. SM-01 simulated 500 and retry|
|POST /meetings|201 A04 and M01|400 array and invalid title, 413 large JSON, A06 same intent 200 and changed payload 409|
|GET /meetings/me|200 history A04, C01, L01|Empty array R03 and aborted network|
|GET /meetings/code/:code|200 lobby M01|404 invalid, 423 locked, 410 ended, removal restriction|
|POST M/join|200 A04 preflight|400 missing code, preflight grants no seat|
|POST M/leave|204 twice A04|Repeated release idempotent|
|PATCH M/settings|200 I07 and M01|400 numeric lock, locked guest 423|
|POST M/end|200 I07, A04|403 guest, 410 repeated|
|GET M/participants|200 A04|403 before live join|
|POST M/participants/:user/remove|200 I07|Removed user cannot rejoin|
|GET M/messages|200 I04|403 unrelated user, duplicate UUID stored once|
|GET M/files|200 A04, SM-07|Empty array and live deletion|
|POST M/files|201 M01 and I05|400 empty and oversize, 415 wrong signature, R03 interrupted request|
|GET M/files/:fid/download|200 identical contents M01, I05|403 unrelated, 404 missing|
|DELETE M/files/:fid|204 I05|M01 metadata gone and viewer list cleared|
|GET M/whiteboard|200 I06 and M01|403 unrelated, simulated 500 SM-05|
|GET M/ice-config|200 A04 and M01|A03 sign-in required. Real TURN unavailable|

No 422 response is specified by this application. Controlled 500 responses do not represent server crashes. No filtering, pagination or sort parameter contract exists. The route list omits implicit HEAD and preflight middleware.
