# Defect register · 16 December 2026
All findings reproduced on the Windows test host, synthetic data only, fresh local MongoDB 8.0.12 and Express. Browser discovery used Chromium 160, regression used Chromium 158. Priority follows severity. Artifact paths below are relative to qa-artifacts. Trace folders contain the case prefix followed by the scenario and engine. No server crash or stack leak accompanied these failures.

## B01 · P0 · Checkout accepted an unseen amount · CLOSED
Open the ₹26,999 Apple Watch checkout. Change its price to ₹28,000 using the manager session before submitting. Expected a new review. POST /orders returned 201 and stored 2800000 paise. No money moved. The service used correct current prices but lacked the shopper's reviewed basket identity. In server/src/services/cart.js and orders.js the service now fingerprints item IDs, names, quantities and prices and compares inside the transaction. client/src/pages/Orders.jsx submits that value and context/shop.jsx refreshes after conflict. E05 returned 409 with zero committed orders and showed ₹28,000. A09 also changes quantity. Evidence in logs/risk.jsonl, traces/risk/extended-E05… and logs/final.jsonl.

## B02 · P1 · Stale inventory overwrite · CLOSED
Open Edit on Puma with three units. Another customer buys one. Save a description. Expected two units. PATCH /products/:id returned 200 and restored three. The editor resubmitted all fields while the service loaded the latest version and accepted old values. Admin.jsx now sends expectedVersion. models/index.js and services/catalogue.js check revision and optimistic concurrency. services/orders.js increments the revision for sale and restoration. app.js maps collisions to 409. E07 left one unit from two after a sale and returned 409. A09 produced one successful and one rejected editor write. Evidence in traces/risk/extended-E07…, logs/risk.jsonl and logs/final-api.jsonl.

## B03 · P1 · Private profile visible after sibling logout · CLOSED
Sign in, open a second profile tab and sign out in the first. The server revoked access but the second profile retained private text instead of showing sign-in. React Query had no cross-tab session signal. client/src/context/shop.jsx now sends a random non-secret storage notification on authentication changes and reloads sibling views. E06 observes the sign-in heading. A08 confirms revoked access returns 401. Evidence in traces/risk/extended-E06… and reports/final.json.

## B04 · P2 · Offline catalogue stalled · CLOSED
Go offline on the empty cart and choose Browse. Expected a message and one retry. Query paused with a skeleton. The first fix exposed two failures requiring separate retries. In main.jsx and services/api.js offline fetches fail explicitly. components/ui.jsx now retries all active failed reads together. E03 recovers visible articles after one click with no writes. See traces/extended/extended-E03…, traces/repair/extended-E03… and reports/final.json.

## B05 · P2 · Field names changed after validation · CLOSED
Submit checkout without City and PIN. City could no longer be located by its exact label. A nested error changed the accessible name. No order request occurred. pages/Account.jsx now associates a stable label, invalid state and separate description with each input. E01 corrects the invalid form and completes checkout. See traces/baseline/core-E01… and reports/final.json.

## B06 · P2 · Navigation text and accessible names disagreed · CLOSED
Run axe on guest and signed-in navigation. Cart omitted its visible count and Profile differed from Account. Expected voice-control names to include visible text. main.jsx now includes the count and matches Account. E04 had zero matching violations on rerun. No database changes. See logs/extended.jsonl and logs/final.jsonl.

## B07 · P2 · Empty update reported success · CLOSED
As staff submit an empty product patch. Expected 400. Received 200 with no requested field change. The partial schema accepted an empty object. services/catalogue.js now requires an editable field after parsing. A06 checks both products and categories including an unknown-only body. See logs/before-api.jsonl and logs/final-api.jsonl.

## B08 · P3 · Mobile amounts split between digits · CLOSED
At 360 px open a cart or checkout with the ₹7,999 trainers. The final 9 wrapped to another line even though page width fit. The flex row allowed amount shrinkage. client/src/style.css now keeps money intact and lets the description shrink. E04 measures line height and viewport overflow. See screenshots/repair-cart360.png and screenshots/final-cart360.png. Display only, totals unchanged.

## B09 · P2 · Repeated image fallback requests · CLOSED
Interrupt the asset host as related photos load. The initial Vite teardown caused 110 failed /fallback.svg requests. Expected one fallback attempt per failed image. The Photo handler reassigned the same failed URL on each error. components/ui.jsx stops at the fallback. U03 dispatches a second failure and verifies no new assignment. E10 now waits for image decode and closes the tab before stopping Vite. See logs/suite.jsonl, reports/final-vitest.json and logs/final.jsonl.

## Harness observations
The initial E02 selector expected an exact wrapping label for a select that already had a correct combobox name. Switching to the accessible role resolved the test without changing the control. Engine preflight and startup failures are tracked in 12, outside application defect counts.
