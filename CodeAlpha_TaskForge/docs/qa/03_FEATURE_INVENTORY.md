# Requirements and verification inventory

A team includes owner, manager and ordinary members. Endpoints below omit /api/v1. Each row’s executable status is in [traceability](04_REQUIREMENTS_TRACEABILITY.md) and [API evidence](08_API_TEST_REPORT.md).

|Priority and ID|Feature and expected result|Roles and view|Operations|Collections|Required check|
|---|---|---|---|---|---|
|P0 FR-001|Independent accounts retain access across refresh until logout|Guest /register, /login and self /settings|/auth/register, login, logout, me|users, sessions|Register, login, refresh, profile, invalid session, logout|
|P0 FR-002|Create private project and owner atomically|Any user /projects, owner project settings|/projects, /projects/:p|projects, projectmemberships|Create, archive, delete, check cascade|
|P0 FR-003|Invite intended teammate once and revoke access|Team /projects/:id/members and /invitations|/projects/:p/members, invitations, /invitations/:i/accept and revoke|invitations, projectmemberships|Owner invites, managers and members join, leave or remove|
|P0 FR-004|Boards keep valid ordered columns|Team reads, managers configure /projects/:id/board|/boards/:b, columns, /columns/:c|boards, columns|Create, rename, reorder, prevent nonempty deletion|
|P0 FR-005|Cards carry valid assignments, priority, deadline and labels|Project team board, personal /tasks|/boards/:b/tasks, /tasks/:t, /tasks/me|tasks, projectmemberships|Create, assign, reassign, edit, remove|
|P0 FR-006|Position changes persist atomically|Managers or assignee board and task dialog|/tasks/:t/move, columns/reorder|tasks, boards, columns, projects|Pointer drag, select position, concurrent writes, rollback|
|P0 FR-007|Discussion remains attached to the task|Team reads and posts, author edits, ?task=:id|/tasks/:t/comments, /comments/:m|comments, tasks|Two writers, author edit and delete|
|P1 FR-008|Inbox reflects personal events and read state|Recipient /notifications|/notifications, read and read-all|notifications|Assignment delivery, toggles, pagination|
|P1 FR-009|Committed changes reach collaborators|Project team, all workspace pages|/socket.io and REST writes|sessions, projectmemberships, current domain data|Live changes, reconnect, room eviction|
|P1 FR-010|Dashboard counts derive from semantic columns|Self /dashboard, team analytics|/dashboard, /projects/:p/dashboard|tasks, columns, projectmemberships|Compare counts and workload against database|
|P1 FR-011|History reflects committed edits|Project activity tab|/projects/:p/activity|activitylogs|Ordering, pagination, conflict history delta|
|P1 FR-012|Search and filters stay within scope|Team overview, board and personal views|/projects/:p/tasks, /boards/:b/tasks|tasks, columns|Combined filters, search, empty results|
|P2 UX-01|Responsive and keyboard interaction|Guest and signed-in screens|Browser navigation|None|Widths, keyboard, axe and fallbacks|
|P3 UX-02|Recoverable links and useful feedback|Settings, board, invitations|Read and update forms|Browser storage, profile|Corrupt state, missing targets, stale success|
|Optional FR-013|Subtasks, attachments, sprints and calendar|Not implemented|None|None|Not applicable to the internship requirements|
