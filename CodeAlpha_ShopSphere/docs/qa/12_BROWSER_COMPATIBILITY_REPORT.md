# Browser results
Final run used Playwright 1.65.0 on Windows. See reports/final.json under qa-artifacts.

Engine | Core workflow | Additional coverage
---|---|---
Chromium 158.0.8127.18 | PASS in 7.07 s | E02–10 passed
Firefox 159.0 | PASS in 11.71 s | Extended cases scoped to Chromium
WebKit build 2388 | BLOCKED | Exited before creating a page, Windows exit code 3236495362

The shopper flow covers a real cookie session, registration, gallery, search and controls, quantity changes, refresh, sign-out and sign-in, checkout, receipt and cancellation. Browser workers used random ports. Chromium frontend/API 51069, MongoDB 49994. Firefox frontend/API 56708, MongoDB 56704. Vite additionally listened on 5173 in E10. Health returned 200 on all three live entry points.

Earlier Playwright 1.66 reported missing DLLs for Firefox and WebKit, although the installed files existed. Direct launches also failed. The matching 1.65 browser set restored Firefox. WebKit still exited on repeated launch before the first application request. Its runner failure is a blocked test, never a pass. See logs/repair.log, logs/final.log and traces/final/core-E01-customer-journey-and-private-COD-receipt-webkit/trace.zip. CI retains all three targets. No Safari, iOS, Android or physical device certification.
