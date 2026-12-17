# Implementation guide

The root package and lockfile cover both client and server. server/start.js connects and waits for model indexes before listening. app.js composes middleware, authenticated routes, a JSON error boundary and the production static fallback. auth.js signs a session cookie. realtime.js handles subscription control.

routes.js maps verbs to domain functions through controller.js. The latter resolves identifiers in a snapshot transaction, loads the member, checks required privilege, advances the project version and buffers events. Additional per-object checks live in projects.js and work.js. Validators define strict write shapes. reports.js assembles member-filtered data and UTC date comparisons. models.js centralizes relationships and indexes.

The React shell provides identity and mutation helpers through context. Query keys are relative API paths. The workspace subscribes to joined projects. Project, board and analytics code loads on demand. The board uses pointer targets and a native dialog with select controls for keyboard access. A failed move discards the local preview.

```mermaid
stateDiagram-v2
 [*] --> todo
 todo --> working
 working --> review
 review --> working
 review --> done
 done --> todo
 done --> [*]
```

The diagram shows a typical workflow. All column pairs allow direct moves by an authorized actor. The semantic category drives completion independently of display text. A task in a working column counts as in progress. Review counts as open. Deadlines before the current UTC day count as overdue for open tasks.
