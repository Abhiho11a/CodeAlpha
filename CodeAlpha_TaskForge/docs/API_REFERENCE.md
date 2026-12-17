# HTTP API v1

Prefix every path with `/api/v1`. Use JSON and credentials including the tf cookie. All writes require `X-TaskForge: 1`. Send `X-Project-Version: 0` or the newer integer returned by project detail for existing project writes, including comments, member operations and revocations. Project creation and token acceptance are exceptions. Responses for project-scoped operations include the version header. Fetch fresh details after acceptance.

Successful GET, PATCH, DELETE, login and logout return 200. Other POSTs return 201. Acknowledgements are `{"ok":true}`. Invalid inputs return 400, anonymous requests 401, denied actions 403, missing or hidden resources 404, duplicate or stale operations 409, oversized requests 413, rate limits 429 and internal errors 500. Errors generally return `{"error":"message"}`. Rate limiting can return text. Health can return 503. For a 409 reload details, review changes and retry only with an updated revision. Inspect duplicate, invitation or nonempty-column errors before retrying.

IDs are 24-character hex strings. Dates are YYYY-MM-DD or empty. Timestamps are ISO strings. Document responses include _id, createdAt, updatedAt and the fields below. Arrays are plain JSON arrays. Activity and notifications support one-based page and limit from 1 to 100, default 50, newest first. Notifications also include hasMore. Activity accepts pagination=true to return {items,hasMore} instead of an array. Empty project, column and task PATCH bodies return 400. Other collections return the full scoped list. See [permissions](RBAC_MATRIX.md) for all roles. Paths use :id for the resource immediately preceding it.

## System and users

| Method and path | Body or access | Result |
|---|---|---|
| GET /health | Public | {ok} |
| POST /auth/register | {name,email,password} | User and cookie |
| POST /auth/login | {email,password} | User and cookie |
| POST /auth/logout | Signed in | Ack and cleared cookie |
| GET /auth/me | Signed in | User {name,email,avatar?} |
| PATCH /auth/me | {name,avatar?} up to four initials | User |
| GET /dashboard | Signed in | {projects,tasks,activity} for current account |

Name and title have a maximum of 100 characters. Passwords require 10+ characters and at most 72 bytes. Description has a 5000-character maximum.

## Projects and access

Project fields are name, description, status, startDate and dueDate. Only name is required for creation. Status choices are Planning, Active, On Hold, Completed and Archived. Results include ownerId and version. A membership carries projectId, userId, role and joinedAt. A listing includes name and avatar. Invitation records include projectId, invitedEmail, invitedBy, role, status, expiresAt and acceptedAt when applicable.

| Method and path | Input or access | Result |
|---|---|---|
| POST /projects | Project fields | Project |
| GET /projects | Signed in | Project[] with role |
| GET /projects/:id | Member or higher | Project plus role, boards, columns, members, tasks, invitations and analytics |
| PATCH /projects/:id | Owner, subset of project fields | Project |
| DELETE /projects/:id | Owner | Ack |
| GET /projects/:id/dashboard | Project access | {active,completed,inProgress,overdue,completion,priorities,workload}, distributions are {name,count}[] |
| GET /projects/:id/activity | Project access, paged | {projectId,actorId,actor,entityType,entityId,action,metadata}[] |
| GET /projects/:id/members | Project access | Membership[] |
| POST /projects/:id/invitations | Owner or manager, {invitedEmail,role} | {_id,token,expiresAt} once |
| GET /invitations/me | Signed in | Invitation[] for own email |
| POST /invitations/:id/accept | Invited account, {token} | Membership |
| POST /invitations/:id/revoke | Owner or issuing manager | Ack |
| PATCH /projects/:id/members/:userId | Owner, {role} | Membership |
| DELETE /projects/:id/members/:userId | Owner or self, nonowner target | Ack |

Invitable roles are Manager and Member. Managers can grant Member only. Send a private link of the form `/invite/<_id>#<token>`.

## Boards, cards and discussion

Board has projectId, name and version. Column has projectId, boardId, name, position and semanticStatus (todo, working, review or done). Board configuration requires owner or manager privileges. All project participants can read.

| Method and path | Input | Result |
|---|---|---|
| GET /projects/:id/boards | — | Board[] |
| POST /projects/:id/boards | {name} | Board with default columns created separately |
| GET /boards/:id | — | Board plus columns |
| PATCH /boards/:id | {name} | Board |
| POST /boards/:id/columns | {name,semanticStatus} | Board |
| PATCH /columns/:id | {name?,semanticStatus?} | Board |
| DELETE /columns/:id | Empty, nonfinal column | Board |
| PATCH /boards/:id/columns/reorder | {ids} complete ordered ID array | Board |
| POST /boards/:id/tasks | {columnId,title,description?,assigneeId?,priority?,dueDate?,labels?} | Task |
| GET /boards/:id/tasks | Filters | Task[] |
| GET /projects/:id/tasks | Filters | Task[] |
| GET /tasks/me | Signed in | Assigned Task[] |
| GET /tasks/:id | Project access | Task |
| PATCH /tasks/:id | Manager or owner, subset of create fields except columnId | Task |
| PATCH /tasks/:id/move | Manager, owner or assignee, {columnId,position} zero-based | Task |
| DELETE /tasks/:id | Owner | Ack |
| GET /tasks/:id/comments | Project access | Comment[] oldest first |
| POST /tasks/:id/comments | {content} 1–3000 characters | Comment |
| PATCH /comments/:id | Author, {content} | Comment |
| DELETE /comments/:id | Author | Deleted Comment |
| GET /notifications | Own, paged | {items,unread} |
| PATCH /notifications/:id/read | {isRead} boolean default true | Notification |
| PATCH /notifications/read-all | Own | Ack |

Task includes input fields, projectId, boardId, createdBy, position and version. Set assigneeId to null to unassign. Member creation allows only self or null. Priority is Low, Medium, High or Urgent. Labels are up to 12 strings of 1–32 characters. Lists add state, done and overdue. Filters are q, assigneeId (or none), priority, label, dueDate and completed (true or false). Comment includes projectId, taskId, authorId, author and content. Notification includes recipientId, actorId, projectId, type, entityId, message and isRead.

Example sequence after signing in

```js
const headers = {'Content-Type':'application/json', 'X-TaskForge':'1'}
const created = await fetch('/api/v1/projects', {method:'POST', headers, body:JSON.stringify({name:'Launch'})}).then(r=>r.json())
const p = await fetch('/api/v1/projects/'+created._id).then(r=>r.json())
const result = await fetch('/api/v1/boards/'+p.boards[0]._id+'/tasks', {
  method:'POST', headers:{...headers,'X-Project-Version':String(p.version)},
  body:JSON.stringify({title:'Review copy',columnId:p.columns[0]._id})
})
console.log(result.status,await result.json())
```
