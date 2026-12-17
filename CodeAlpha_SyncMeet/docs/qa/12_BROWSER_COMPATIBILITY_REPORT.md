# Browser compatibility
C01 starts two independent browser contexts, registers through forms, changes name and avatar, reloads the session, joins via link, checks a live roster and chat, exchanges and verifies a file, leaves, checks host and attendee information and reauthenticates into history.

|Engine|Observed result|Assessment|
|---|---|---|
|Chrome 159.0.8154.58 via Chromium project|C01, M01, S01 and regression cases passed|PASS on this Windows host with synthetic devices|
|Playwright Firefox 1586|Host dependency validation failed on mozglue.dll. Explicit launch also failed with spawn UNKNOWN.|BLOCKED before page creation|
|Playwright WebKit 2405|Host reported lcms2-2.dll, JavaScriptCore.dll and WebKit2.dll unavailable for loading. Explicit launch exited with code 3236495362.|BLOCKED before page creation|

The DLLs were present on disk. A process-local search-path retry did not resolve loading. No browser result was inferred from filesystem presence. The full command retains a nonzero exit and both cases. The Linux CI workflow now requests all engines with system dependencies. Run it on a compatible host to obtain independent evidence. Do not infer Safari or physical iOS results. See qa-artifacts/logs/final-qa.log and reports/final/index.html.
