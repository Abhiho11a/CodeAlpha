# API results

All 44 explicit HTTP operations under /api/v1 were invoked against Express. No explicit PUT is defined. See [field limits and response shapes](../API_REFERENCE.md). V means X-Project-Version. Non-public calls require the tf session. All writes require X-TaskForge set to 1 and JSON for bodies. The first result is the happy status and expected shape. Other columns show actual additional statuses. The runner checks the top-level response type and representative fields, not every nested property. Invalid ID substitutions apply to the first route parameter. Empty PATCH requests on project, column and task were retested against the current resource version.

|Method and path|Rights|Body or query|Success|Additional observations|
|---|---|---|---|---|
|GET /health|public|–|200 ok|—|
|POST /auth/register|public|name,email,password|201 User|case duplicate 409, short 400, role not in schema 400, malformed 400, empty 400, wrong type 400|
|POST /auth/login|public|email,password|200 User|wrong password 401, unknown account 401, malformed 400, empty 400, wrong type 400|
|POST /auth/logout|self|–|200 ok|guest 401, invalid 401, expired session 401, malformed 400|
|GET /auth/me|self|–|200 User|guest 401, invalid 401, expired session 401, logged out 401|
|PATCH /auth/me|self|name,avatar?|200 User|guest 401, invalid 401, expired session 401, malformed 400, empty 400, wrong type 400|
|GET /dashboard|self|–|200 Dashboard|guest 401, invalid 401, expired session 401|
|GET /projects|self|–|200 Project[]|guest 401, invalid 401, expired session 401|
|POST /projects|self|Project|201 Project|guest 401, invalid 401, expired session 401, malformed 400, empty 400, wrong type 400, long name 400, oversized 413, date range 400|
|GET /projects/:p|team|–|200 Detail|guest 401, invalid 401, expired session 401, bad ID 400, absent ID 404|
|PATCH /projects/:p|owner V|partial Project|200 Project|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, unrelated 404, wrong type 400, empty patch 400|
|DELETE /projects/:p|owner V|–|200 ok|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, unrelated 404, manager 403|
|GET /projects/:p/dashboard|team|–|200 Stats|guest 401, invalid 401, expired session 401, bad ID 400, absent ID 404|
|GET /projects/:p/activity|team|page|200 Log[]|guest 401, invalid 401, expired session 401, bad ID 400, absent ID 404, page=0 400, page=-1 400, limit=101 400|
|GET /projects/:p/tasks|team|filters|200 Task[]|guest 401, invalid 401, expired session 401, bad ID 400, absent ID 404|
|GET /projects/:p/members|team|–|200 Member[]|guest 401, invalid 401, expired session 401, bad ID 400, absent ID 404|
|POST /projects/:p/invitations|manage V|invitedEmail,role|201 Link|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, unrelated 404, empty 400, wrong type 400, duplicate 409, second invite 201|
|GET /invitations/me|self|–|200 Invite[]|guest 401, invalid 401, expired session 401|
|POST /invitations/:i/accept|invitee|token|201 Member|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, empty 400, wrong type 400, replay 409|
|POST /invitations/:i/revoke|owner or issuing manager V|–|201 ok|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404|
|PATCH /projects/:p/members/:u|owner V|role|200 Member|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, unrelated 404, empty 400, wrong type 400|
|DELETE /projects/:p/members/:u|owner or self V|–|200 ok|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, unrelated 404|
|GET /projects/:p/boards|team|–|200 Board[]|guest 401, invalid 401, expired session 401, bad ID 400, absent ID 404|
|POST /projects/:p/boards|manage V|name|201 Board|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, unrelated 404, empty 400, wrong type 400|
|GET /boards/:b|team|–|200 Board|guest 401, invalid 401, expired session 401, bad ID 400, absent ID 404|
|PATCH /boards/:b|manage V|name|200 Board|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, empty 400, wrong type 400|
|POST /boards/:b/columns|manage V|Column|201 Board|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, empty 400, wrong type 400|
|PATCH /boards/:b/columns/reorder|manage V|ids[]|200 Board|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, empty 400, wrong type 400|
|PATCH /columns/:c|manage V|partial Column|200 Board|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, wrong type 400, empty patch 400|
|DELETE /columns/:c|manage V|empty nonfinal|200 Board|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404|
|POST /boards/:b/tasks|team V|columnId + Task|201 Task|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, empty 400, wrong type 400|
|GET /boards/:b/tasks|team|filters|200 Task[]|guest 401, invalid 401, expired session 401, bad ID 400, absent ID 404|
|GET /tasks/me|self|–|200 Task[]|guest 401, invalid 401, expired session 401|
|GET /tasks/:t|team|–|200 Task|guest 401, invalid 401, expired session 401, bad ID 400, absent ID 404|
|PATCH /tasks/:t|manage V|partial Task|200 Task|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, wrong type 400, empty patch 400|
|DELETE /tasks/:t|owner V|–|200 ok|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404|
|PATCH /tasks/:t/move|manage or assigned V|columnId,position|200 Task|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, wrong type 400, empty 400, negative 400|
|GET /tasks/:t/comments|team|–|200 Comment[]|guest 401, invalid 401, expired session 401, bad ID 400, absent ID 404|
|POST /tasks/:t/comments|team V|content|201 Comment|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, wrong type 400, empty 400|
|PATCH /comments/:m|author V|content|200 Comment|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, empty 400, wrong type 400|
|DELETE /comments/:m|author V|–|200 Comment|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404|
|GET /notifications|self|page|200 Inbox|guest 401, invalid 401, expired session 401, page=0 400, page=-1 400, limit=101 400|
|PATCH /notifications/read-all|self|–|200 ok|guest 401, invalid 401, expired session 401, malformed 400|
|PATCH /notifications/:n/read|recipient|isRead?|200 Notification|guest 401, invalid 401, expired session 401, malformed 400, bad ID 400, absent ID 404, wrong type 400|

The guest, malformed cookie and expired server-session checks cover all 41 protected operations. Role/ownership combinations and boundary values are sampled. Malformed JSON applies to writes. No speculative requirement for PUT, 204 or 422 was added.
