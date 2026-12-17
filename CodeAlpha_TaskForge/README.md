# TaskForge

**Plan smarter. Collaborate better. Deliver faster.**

CodeAlpha Full Stack Development Internship · Task 3 · Project Management Tool  
Suggested GitHub repository `CodeAlpha_TaskForge`

TaskForge is a React and Express workspace for private group projects. Teams invite collaborators, assign work, drag cards across boards, discuss decisions and follow deadlines. MongoDB stores the work and Socket.IO signals committed changes. The application includes personal and project dashboards, activity history, project-wide filters and a persistent inbox.

![TaskForge desktop board](docs/board-1440.png)

## Run the local demo

Install Node 24 and npm. From the repository root run

```sh
npm ci
npm run demo
```

Visit [TaskForge](http://127.0.0.1:4183). Use **mira@example.test** and the generated **SEED_PASSWORD** in `server/.env`. Use **ava@example.test** with the same local password in a private window. The demo builds the SPA, creates local secrets if missing, starts MongoDB 8.0.12 on loopback and seeds an empty database. The first run needs access to MongoDB binary downloads. Keep the terminal open. Ctrl+C stops the demo. The local database lives in ignored `.data/`. Use Chrome for the loopback demo with Secure cookies.

## Develop with hot reload

Stop the demo first. Run `npm run setup`, then `npm run db` in a dedicated terminal. Wait for the replica set URI. In a second terminal run `npm run seed` only for an empty development database, then `npm run dev`. Open [Vite](http://localhost:5183). Vite forwards API and Socket.IO traffic to port 4083. For Atlas, skip both local database and seed commands and configure MONGO_URI in server/.env. Seeding is restricted to the local taskforge database. The demo always uses its own local database.

No SMTP service is needed. Generate a link in Members and share it privately. Each invitation requires its secret and a matching authenticated account. Six demo accounts use the names mira, leo, ava, sam, nora and ishaan at example.test. Seeding never drops collections. Duplicate demo emails abort the seed transaction.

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
