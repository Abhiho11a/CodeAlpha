# Browser compatibility

|Engine|Version or condition|Result|
|---|---|---|
|Chrome|159.0.8154.58|PASS|
|Firefox|159.0|PASS|
|WebKit|Windows launch failed|BLOCKED|

Headless engines each attempted login, navigation, form-based task creation and assignment, delivery to a separate browser context, status movement and reload. WebKit build 2388 exited before loading TaskForge. An independent launch reproduced exit code 3236495362. This establishes an infrastructure blocker, not a Safari application failure. Recheck with the matching Playwright binaries on a supported host using QA_ONLY=compat. No physical iPhone, Safari, Edge or assistive technology certification.
