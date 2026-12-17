# Regression summary

|Suite|Planned|Pass|Fail|Blocked|
|---|---|---|---|---|
|api|329|329|0|0|
|journey|23|23|0|0|
|views|110|110|0|0|
|faults|18|18|0|0|
|compat|3|2|0|1|
|controls|10|10|0|0|
|load|6|6|0|0|

The comparison baseline combines verifiedapi, verifiedjourney, baseviews, verifiedfaults, basecompat and baseload in qa-artifacts/reports. Their conclusive failures include seven API assertions, 14 route/accessibility assertions and seven fault assertions. Several checks cover the same root cause. WebKit failed before application startup and is classified separately. The first combined retest had 488 passes, one blocked engine and no failures. The final sweep also includes ten control cases.

Commands npm run lint, npm test -- --reporter=verbose, npm run build and npm run smoke each returned 0. npm run qa returned 2 for a blocked engine. Exit summaries, output and timing are in qa-artifacts/logs/release-*. The clean install used npm ci with a temporary prefix and returned 0. npm emitted blocked install-script warnings and Rollup ignored two Zod annotations.

The raw browser console was not silent. During route coverage there were 51 browser error messages paired with missing-session or deliberately invalid resource HTTP responses. These remain visible in logs. Only unexpected console failures, broken assets and page exceptions fail ordinary rendering assertions. Explicit HTTP failures during negative and intercepted tests are intentional.
