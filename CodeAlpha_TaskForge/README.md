# TaskForge · Team project management

**CodeAlpha Full Stack Development Internship · Task 3**

[Live application](https://codealpha-taskforge.netlify.app/) · [API health](https://taskforge-3swj.onrender.com/api/v1/health) · [User guide](docs/USER_GUIDE.md) · [API reference](docs/API_REFERENCE.md) · [Site administration](#site-administration)

TaskForge is a React and Express workspace for private group projects. Teams invite collaborators, assign work, drag cards across boards, discuss decisions and follow deadlines. MongoDB stores the work and Socket.IO signals committed changes. The application includes personal and project dashboards, activity history, project-wide filters and a persistent inbox.

![TaskForge desktop board](docs/board-1440.png)

## Get the project

Clone once. If you already have the repository, enter the project directory directly. Each project has its own npm scripts, lockfile and configuration.

```sh
git clone https://github.com/Abhiho11a/CodeAlpha.git
cd CodeAlpha/CodeAlpha_TaskForge
```

## Run the local demo

Install Node 24 and npm. From this project directory run

```sh
npm ci
npm run demo
```

Visit [TaskForge](http://127.0.0.1:4183). Use **mira@example.test** and the generated **SEED_PASSWORD** in `server/.env`. Use **ava@example.test** with the same local password in a private window. The demo builds the SPA, creates local secrets if missing, starts MongoDB 8.0.12 on loopback and seeds an empty database. The first run needs access to MongoDB binary downloads. Keep the terminal open. Ctrl+C stops the demo. The local database lives in ignored `.data/`. Use Chrome for the loopback demo with Secure cookies.

## Develop with hot reload

Stop the demo first. Run `npm run setup`, then `npm run db` in a dedicated terminal. Wait for the replica set URI. In a second terminal run `npm run seed` only for an empty development database, then `npm run dev`. Open [Vite](http://localhost:5183). Vite forwards API and Socket.IO traffic to port 4083. For Atlas, skip both local database and seed commands and configure MONGO_URI in server/.env. Seeding is restricted to the local taskforge database. The demo always uses its own local database.

No SMTP service is needed. Generate a link in Members and share it privately. Each invitation requires its secret and a matching authenticated account. Six demo accounts use the names mira, leo, ava, sam, nora and ishaan at example.test. Seeding never drops collections. Duplicate demo emails abort the seed transaction.

## Walk through a project

1. Create a project from **/projects** and open its board. Add a task with an assignee, priority and due date.
2. In Members, invite another account. Open the private link in a second browser profile signed in with that email.
3. Move a card to In Progress, add a comment and inspect the board from the other profile. Check **/tasks** for personal assignments and **/notifications** for inbox updates.
4. Review project activity and compare the project dashboard with the personal dashboard. Use **/invitations** to review incoming invites.

### Roles and concurrent edits

| Role | Project permissions |
| --- | --- |
| Owner | Manage settings, archive or delete the project, invite collaborators and change team roles |
| Manager | Invite members and revoke their own pending invitations |
| Member | Read the board, tasks, reports and project history and participate in the team's work |

Roles are scoped to a project. See the [full permission matrix](docs/RBAC_MATRIX.md) before changing access rules.

The React board uses dnd-kit and TanStack Query. The Express API checks membership and uses MongoDB transactions. Send the session cookie and `X-TaskForge: 1` for writes. Existing project edits also require the latest `X-Project-Version`. Socket.IO signals committed updates so other clients can refresh. See [project operations](server/projects.js) and [socket rooms](server/realtime.js).

## Site administration

Open the [separate dashboard](https://codealpha-taskforge.netlify.app/control/) with the operator username `admin` and this deployment's private password. Regular app accounts cannot open the management API.

Inspect projects, tasks, memberships, invitations and activity history. Revoke pending invitations or set a project to Active, On Hold or Archived. Project owners retain their project-specific permissions.

Operators can search accounts, suspend or restore access, revoke sessions and pause registration. The activity view refreshes every 30 seconds on its first page while visible. It shows recorded API actions, actor IDs when available, outcomes and administrative changes. Events expire after 90 days. Earlier activity cannot be reconstructed from this log.

### Configure a new deployment

1. Generate a unique password in a password manager. Keep it within bcrypt's 72-byte limit.
2. Generate a bcrypt hash locally with bcryptjs using cost 12. Store the hash as `SITE_ADMIN_HASH` in the backend environment and redeploy. Keep plaintext and hashes out of Git and client build variables.
3. Confirm that sign-in works at **/control/** and that signing out blocks access. Admin sessions last one hour. Rotating the hash invalidates existing sessions.

The [controller](server/control.js) enforces session checks and the [site policy](server/control-policy.js) defines the available operations. The [dashboard](client/public/control/index.html) calls **/control-api/** on its own origin. For local admin development, add a development proxy for that prefix to port 4083 and use the configured browser origin. The default Vite proxy does not forward it.

## Deploy independently

| Component | Configuration |
| --- | --- |
| Netlify | Base directory `CodeAlpha_TaskForge`, build `npm run build`, publish `client/dist` |
| Render | Same project root, Node 24, `npm ci --omit=dev`, then `npm start` |
| Database | Set `MONGO_URI` to a dedicated MongoDB database |
| Authentication | Set a strong private `JWT_SECRET` and set `CLIENT_ORIGIN` to the exact frontend origin without a trailing slash |
| Health check | [GET /api/v1/health](https://taskforge-3swj.onrender.com/api/v1/health) on the backend |

Use the [monorepo Render configuration](../render.yaml) for the split deployment. Set PROXY_HOPS to 1 behind the configured proxy. For separate Netlify and Render domains, enable CROSS_SITE=true over HTTPS. Browser restrictions on third-party cookies can affect sign-in. Check the **/control-api/** destination in [netlify.toml](netlify.toml) when moving services.

Set VITE_API_ORIGIN to the Render origin. Use a MongoDB replica set for transactions and keep the API and Socket.IO on the same service.

## Troubleshooting

For a stale-version 409, fetch current project details, compare the latest edits and retry with the new version. For a rejected invitation, verify the signed-in email and check whether the invitation has expired or been revoked.

If writes fail with 403, compare the browser origin with `CLIENT_ORIGIN`, including scheme and port. For a 503 on the admin sign-in page, check that the running backend has SITE_ADMIN_HASH and inspect its health endpoint.

## Verify

```sh
npm run lint
npm test
npm run build
npm run smoke
```

The smoke test needs an installed Chrome browser, or set BROWSER_CHANNEL to msedge for Edge. Tests create isolated MongoDB replica sets with temporary data. No production connection is needed.

## Release audit

Run `npm run qa` after building. This launches disposable databases and real browsers. The [QA environment](docs/qa/02_TEST_ENVIRONMENT.md) explains prerequisites. See the [release report](docs/qa/18_FINAL_QA_REPORT.md) for scope and limitations.

## Repository map

- client/src contains the React Router workspace, TanStack Query data, dnd-kit board, forms and analytics.
- server contains the Express API, Mongoose models and transactional services, JWT sessions, sockets and local tools.
- [Requirements](docs/REQUIREMENTS.md) · [Traceability](docs/REQUIREMENTS_TRACEABILITY.md) · [User guide](docs/USER_GUIDE.md) · [Demo script](docs/DEMO_SCRIPT.md)
- [Architecture](docs/HLD.md) · [Implementation](docs/LLD.md) · [Database](docs/DATABASE_DESIGN.md) · [Concurrency](docs/CONCURRENCY_DESIGN.md) · [Real time](docs/REALTIME_ARCHITECTURE.md)
- [API](docs/API_REFERENCE.md) · [Permissions](docs/RBAC_MATRIX.md) · [Security](docs/SECURITY.md) · [Test report](docs/TEST_REPORT.md) · [Deployment](docs/DEPLOYMENT.md)
