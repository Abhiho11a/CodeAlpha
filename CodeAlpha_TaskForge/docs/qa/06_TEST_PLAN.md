# Release test plan

Start from the checked-in contract inventory. Use npm ci in a clean workspace, then lint, test, build, smoke and qa. Retain the original result before changing application code. Each test group gets a loopback port and unique database on the disposable replica set. A restart inside the API group deliberately preserves that group’s database and secret. No test points at MONGO_URI. All writes use fictional accounts. The UI workflow starts with an empty database.

|Group|Setup and procedure|Pass condition|
|---|---|---|
|Unit and integration|Vitest, Testing Library and Supertest|Component behavior, permissions, isolation, rollback and live events match assertions|
|API|Instantiate all entries in tests/qa/routes.json, send JSON, read selected fields and status codes|Expected HTTP codes and shape, no hash fields or stack paths in responses|
|Journey|Register owner, manager, member and unrelated user through Chrome. Invite the first two collaborators, create and mutate real work, remove members and delete project.|Independent contexts agree with MongoDB after each checkpoint|
|Views|Navigate to route fixtures, observe assets, compare document width, run axe and check redirects|Meaningful UI, no unexpected exceptions or asset failures, valid mobile layout|
|Faults|Control selected HTTP responses and offline state, then restore real operations|Visible recovery, retained edits, no duplicate writes or stale success|
|Compatibility|Repeat login and task collaboration in each launched engine|Independent user can move the new card, reload confirms it|
|Controls|Check invitation revocation, form behavior, history, rollback, database invariants and infrastructure headers|Expected database records and browser state|
|Load|Read dashboard, statistics and search at bounded concurrency|Correct responses, stable task count and recorded distributions|

Keep browser traces limited to anonymous pages. Screenshots use synthetic data, with input masks on failures. Do not share raw audit folders externally. A browser launch failure is BLOCKED and gives exit 2. Assertion failures give exit 1. No assertion receives an automatic retry. Run the affected scenario after diagnosis and the complete suite before closure. All P0 and P1 defects must be closed for release. A missing mandatory check blocks acceptance.
