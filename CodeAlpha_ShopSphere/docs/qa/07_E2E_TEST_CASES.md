# Executed case ledger
The environment in 02 is the common precondition. A cases use two customers and an admin with an audio item. S cases use the original separate fixture, U cases use jsdom or the delivery schema. E cases start with the 35-item demonstration catalogue and random identities. See 03 for the module corresponding to each F number. Durations are runner-reported milliseconds, excluding shared setup. A blocked duration reflects launch handling only.

Evidence keys under qa-artifacts are V for reports/final-vitest.json, A for that file plus logs/final-api.jsonl, and E for reports/final.json plus logs/final.jsonl and reports/final/index.html. Locate cases by prefix or title in the matching spec. S and U numbers follow source order.

ID | Requirement | Steps and test data | Expected | Observed | ms | Evidence | Result
---|---|---|---|---|---:|---|---
A01 | F01–02 | Register mixed-case duplicates concurrently, inspect hash and cookie, patch name | One user, role unchanged | 201/409, bcrypt verified, profile saved | 558.6 | A | PASS
A02 | F01 | Send invalid forms, expired sessions, malformed JSON, wrong origin and 34 KiB | Reject without logout | 400/401/403/413, session retained | 49.9 | A | PASS
A03 | F08–09 | Request private routes as guest and staff routes as buyer | Deny all | 401 and 403 respectively | 133.4 | A | PASS
A04 | F03–05 | Seed Café speaker, filter Unicode, hide parent and item, attempt checkout | Hide and preserve stock | No orders, 10 left | 338.4 | A | PASS
A05 | F06–07 | Order three discounted units, rename product, cancel, disconnect, reconnect | Snapshot and inventory consistent | 370368 paise, 10 restored, receipt retained | 304.9 | A | PASS
A06 | F08 | PATCH empty product and unknown-only category | Client errors | Both 400 | 9.3 | A | PASS
A07 | F05 | Simultaneous first adds on new cart | Both increments | Two 200s, quantity 2 | 42.5 | A | PASS
A08 | F01 | Login on second client, logout, test previous session and exhaust validation window | Revocation and throttling | 401 then 429 on limit | 267.1 | A | PASS
A09 | F05 F08 | Race editors, set 99 units, change quantity, submit old quote | Preserve newer write and reject stale cart | 200/409 edits, stale order rejected | 86.9 | A | PASS
S01 | F01 | Repeat registration, invalid login and forbidden role | No elevation or duplicates | 409/400/401/403 | 535.3 | V | PASS
S02 | F03 F08 | Create two speakers, edit, filter, paginate, deactivate | Accurate second page and hidden item | One of two, then 404 | 64.7 | V | PASS
S03 | F05–07 | Reject bad quantities, re-login, race same-key checkout and cancellations | One charge and refund of inventory | 22000 paise, original stock restored | 518.6 | V | PASS
S04 | F06 F09 | Race two buyers for one unit and deliver winner | One sale, no oversell | 201/409, zero stock, 12000 revenue | 186.6 | V | PASS
S05 | F12 | Seed twice and inspect files | No duplicate demo rows | 35 demo rows and referenced media present | 337.3 | V | PASS
U01 | F04 | Render counter at maximum and sale price with paise | Disable increase and format INR | Decrement and price correct | 76.2 | V | PASS
U02 | F06 | Validate Pune delivery, short phone and PIN | Accept valid only | All three schema decisions correct | 2.5 | V | PASS
U03 | F11 | Fire image error twice and spy on second src assignment | Stop after one fallback | No repeated assignment | 5.7 | V | PASS
E01 chromium | F01–07 | Search and inspect Puma, register, edit profile, add two lines, remove, re-login, validate, place and cancel | Correct COD and restoration | ₹15,998, stock 3 → 1 → 3, empty cart | 7066 | E | PASS
E01 firefox | F01–07 | Search and inspect Puma, register, edit profile, add two lines, remove, re-login, validate, place and cancel | Correct COD and restoration | ₹15,998, stock 3 → 1 → 3, empty cart | 11712 | E | PASS
E01 webkit | F01–07 | Search and inspect Puma, register, edit profile, add two lines, remove, re-login, validate, place and cancel | Correct COD and restoration | Engine exited before navigation | 4 | E | BLOCKED
E02 chromium | F08–09 | Manager creates Workspace and speaker, edits and hides it, restores and fulfils buyer order | Matching catalogue and totals | 36 products, 2 customers, 2 orders, 17 low, ₹1,100 delivered | 6439 | E | PASS
E03 chromium | F10 | Keyboard search, history, restricted admin, dismiss then confirm clear, offline retry, logout | Recover with one retry | Articles returned and profile hidden | 3095 | E | PASS
E04 chromium | F10–11 | Sweep 15 pages across seven sizes, decode images, scan axe | No overflow, split line totals or selected violations | 105 observations and 15 scans | 21203 | E | PASS
E05 chromium | F06 | Reprice Watch while checkout remains open | Review changed amount | 409, no receipt, updated ₹28,000 | 2408 | E | PASS
E06 chromium | F02 | Keep second profile tab open during logout | Redirect to login | Sign-in heading appeared | 2056 | E | PASS
E07 chromium | F08 | Open trainer editor, sell one, save old form | Preserve deduction | 409, one left from two | 2298 | E | PASS
E08 chromium | F06 | Hold committed response, check submit disabled, abort response then retry | Exactly one receipt | One persisted order, zero cart lines | 2150 | E | PASS
E09 chromium | F01 F04 | Submit invalid registration, correct, check zero stock, clear cookie and try wrong password | Visible validation and session guard | Disabled purchase and sign-in required | 3069 | E | PASS
E10 chromium | F10 | Start Vite proxy, check health and reload nested Puma URL | Real API and gallery | 200 and decoded images | 3063 | E | PASS
