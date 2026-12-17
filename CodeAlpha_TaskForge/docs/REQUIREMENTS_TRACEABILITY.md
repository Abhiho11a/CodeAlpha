# Acceptance evidence

| Requirement | Implementation | Verification |
|---|---|---|
| FR-001 accounts | auth.js, Auth.jsx, App.jsx | Registration, login, cookie revocation, protected routes, UI submission |
| FR-002 projects | projects.js, Project.jsx | Owner membership, default board, archive, deletion and browser creation |
| FR-003 team | projects.js, controller.js | Pending uniqueness, expiry, email, secret, replay, revocation, roles, removal and browser invitation |
| FR-004 boards | projects.js, work.js | Board creation, invalid column relationships, permutation, rename and nonempty deletion checks |
| FR-005 tasks | work.js, Task.jsx | Creation, assignment, restricted fields, removal cleanup, status and concurrent edits |
| FR-006 Kanban | Board.jsx, controller.js | Optimistic array unit test, select interaction, Chrome drag, persisted positions, stale and simultaneous writes |
| FR-007 discussion | work.js, Task.jsx | Author-only updates, hidden cross-project comments, creation, editing, deletion and two-session reading |
| FR-008 notifications | controller.js, routes.js, App.jsx | Persistent inbox scope and read-all tests, assignment and comment producers |
| FR-009 live delivery | realtime.js, App.jsx | Handshake, forbidden rooms, delivery, reconnection, eviction and Chrome synchronization |
| FR-010 analytics | reports.js, Analytics.jsx | Semantic status calculations, rename check and browser chart render |
| FR-011 history | controller.js, shared.jsx | Transactional log construction, seeded history, cross-project rejection |
| FR-012 filters | reports.js, Board.jsx | Combined text, completion and assignee search with nonmember exclusion |
| FR-013 optional backlog | Deferred | No acceptance claim |

The evidence describes the exercised paths. Some UI combinations, deployment paths and edge cases remain manual checks. See TEST_REPORT.md for the exact run scope.
