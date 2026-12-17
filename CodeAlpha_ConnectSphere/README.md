# ConnectSphere

**Connect. Share. Belong.**

CodeAlpha Full Stack Development Internship · Task 2 · CodeAlpha_ConnectSphere

A React and Express social network with persistent MongoDB profiles, posts, comments, likes, follows and notifications. Home uses a chronological social graph. Explore, search, photo uploads and shareable links support discovery.

## Local setup

Use Node 24 and npm from the repository root.

```sh
npm ci
npm run seed
npm run dev
```

Open [ConnectSphere](http://localhost:5187). The API listens on port 4087. Vite proxies API calls, images and sockets. Use localhost consistently for origin checks.

The seed step is optional. Stop the local API before seeding because only one MongoDB process can own .data. With no MONGODB_URI the project starts a real local MongoDB 8.0.12 process with persistent WiredTiger storage. First use may download the binary. Alternatively set MONGODB_URI to a dedicated development database and ALLOW_DEMO_SEED=yes to explicitly enable seeding there.

The seed creates 15 fictional members, 60 posts, 75 follows, 180 likes, 60 comments and 60 notifications. Sign in as **demo_mira@example.test** or **demo_theo@example.test** with DEMO_PASSWORD from the ignored root .env. Seeding generates this value if unset. Repeating it restores missing demo relationships and resets demo password hashes while preserving existing posts. Never seed production.

## Verification

```sh
npm run lint
npm test
npm run build
```

Tests use an isolated MongoDB instance. Vite writes client/dist. The root package-lock.json covers the client and server. See [test report](docs/TEST_REPORT.md) and [deployment configuration](docs/DEPLOYMENT.md).

## Guides

- [User guide](docs/USER_GUIDE.md) and [CodeAlpha recording script](docs/DEMO_SCRIPT.md)
- [Scope](docs/REQUIREMENTS.md) and [traceability](docs/REQUIREMENTS_TRACEABILITY.md)
- [Architecture](docs/HLD.md), [implementation](docs/LLD.md) and [database](docs/DATABASE_DESIGN.md)
- [Social graph](docs/SOCIAL_GRAPH_DESIGN.md) and [feeds](docs/FEED_ARCHITECTURE.md)
- [REST and socket reference](docs/API_REFERENCE.md) and [security](docs/SECURITY.md)
