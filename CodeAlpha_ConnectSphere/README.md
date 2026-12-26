# ConnectSphere · Social network

**CodeAlpha Full Stack Development Internship · Task 2**

[Live application](https://codealpha-connectsphere.netlify.app/) · [API health](https://connectsphere-rmw9.onrender.com/api/v1/health) · [User guide](docs/USER_GUIDE.md) · [API reference](docs/API_REFERENCE.md) · [Site administration](#site-administration)

A React and Express social network with persistent MongoDB profiles, posts, comments, likes, follows and notifications. Home uses a chronological social graph. Explore, search, photo uploads and shareable links support discovery.

## Get the project

Clone once. If you already have the repository, enter the project directory directly. Each project has its own npm scripts, lockfile and configuration.

```sh
git clone https://github.com/Abhiho11a/CodeAlpha.git
cd CodeAlpha/CodeAlpha_ConnectSphere
```

## Local setup

Use Node 24 and npm from this project directory.

```sh
npm ci
npm run seed
npm run dev
```

Open [ConnectSphere](http://localhost:5187). The API listens on port 4087. Vite proxies API calls, images and sockets. Use localhost consistently for origin checks.

The seed step is optional. Stop the local API before seeding because only one MongoDB process can own .data. With no MONGODB_URI the project starts a real local MongoDB 8.0.12 process with persistent WiredTiger storage. First use may download the binary. Alternatively set MONGODB_URI to a dedicated development database and ALLOW_DEMO_SEED=yes to explicitly enable seeding there.

The seed creates 15 fictional members, 60 posts, 75 follows, 180 likes, 60 comments and 60 notifications. Sign in as **demo_mira@example.test** or **demo_theo@example.test** with DEMO_PASSWORD from the ignored root .env. Seeding generates this value if unset. Repeating it restores missing demo relationships and resets demo password hashes while preserving existing posts. Never seed production.

## Try a two-account session

1. Open two separate browser profiles. Sign in with different demo members or create two local accounts.
2. Find the second member through **/search** and follow them. Have that member publish a short post with an optional photo.
3. Compare Home and **/explore**. Home uses follow relationships to select posts. Explore lets you discover posts beyond your own network.
4. Open the post, leave a comment and like it. Check **/notifications** in the author's window, then reload to confirm the event was saved.

### How the feed works

React renders lists from the Express API. MongoDB stores posts, comments, likes, follows and notifications. Socket.IO informs connected clients when notifications change. The stored inbox remains available after reconnecting.

For a custom client, send the session cookie and `X-Sphere: 1` on mutations. Use multipart forms for images. A feed response contains `items` and `next`. Pass the encoded next value as the following request's cursor and stop at null. Page sizes range from 1 to 30. See [post enrichment](server/src/services/posts.js) and [feed selection](server/src/controllers/feed.js).

## Site administration

Open the [separate dashboard](https://codealpha-connectsphere.netlify.app/control/) with the operator username `admin` and this deployment's private password. Regular app accounts cannot open the management API.

Review posts, comments, likes and follow relationships. Hide or restore posts and comments without deleting the underlying records.

Operators can search accounts, suspend or restore access, revoke sessions and pause registration. The activity view refreshes every 30 seconds on its first page while visible. It shows recorded API actions, actor IDs when available, outcomes and administrative changes. Events expire after 90 days. Earlier activity cannot be reconstructed from this log.

### Configure a new deployment

1. Generate a unique password in a password manager. Keep it within bcrypt's 72-byte limit.
2. Generate a bcrypt hash locally with bcryptjs using cost 12. Store the hash as `SITE_ADMIN_HASH` in the backend environment and redeploy. Keep plaintext and hashes out of Git and client build variables.
3. Confirm that sign-in works at **/control/** and that signing out blocks access. Admin sessions last one hour. Rotating the hash invalidates existing sessions.

The [controller](server/src/control.js) enforces session checks and the [site policy](server/src/control-policy.js) defines the available operations. The [dashboard](client/public/control/index.html) calls **/control-api/** on its own origin. For local admin development, add a development proxy for that prefix to port 4087 and use the configured browser origin. The default Vite proxy does not forward it.

## Deploy independently

| Component | Configuration |
| --- | --- |
| Netlify | Base directory `CodeAlpha_ConnectSphere`, build `npm run build`, publish `client/dist` |
| Render | Same project root, Node 24, `npm ci --omit=dev`, then `npm run server` |
| Database | Set `MONGODB_URI` to a dedicated MongoDB database |
| Authentication | Set a strong private `JWT_SECRET` and set `CLIENT_ORIGIN` to the exact frontend origin without a trailing slash |
| Health check | [GET /api/v1/health](https://connectsphere-rmw9.onrender.com/api/v1/health) on the backend |

Use the [monorepo Render configuration](../render.yaml) for the split deployment. Set TRUST_PROXY to 1 behind the configured proxy. For separate Netlify and Render domains, enable CROSS_SITE=true over HTTPS. Browser restrictions on third-party cookies can affect sign-in. Check the **/control-api/** destination in [netlify.toml](netlify.toml) when moving services.

Set VITE_API_URL for the deployed client. Keep it empty when using the Vite proxy. Configure CLOUDINARY_URL on the server for persistent hosted images. Files on an ephemeral filesystem can disappear after redeployment.

## Troubleshooting

An empty Home feed can be expected for a new member. Try Explore and follow an active account. If notifications appear only after reload, inspect the Socket.IO connection and the configured browser origin.

If writes fail with 403, compare the browser origin with `CLIENT_ORIGIN`, including scheme and port. For a 503 on the admin sign-in page, check that the running backend has SITE_ADMIN_HASH and inspect its health endpoint.

## Verification

```sh
npm run lint
npm test
npm run build
```

Tests use an isolated MongoDB instance. Vite writes client/dist. The project package-lock.json covers the client and server. See [test report](docs/TEST_REPORT.md) and [deployment configuration](docs/DEPLOYMENT.md).

## Guides

- [User guide](docs/USER_GUIDE.md) and [CodeAlpha recording script](docs/DEMO_SCRIPT.md)
- [Scope](docs/REQUIREMENTS.md) and [traceability](docs/REQUIREMENTS_TRACEABILITY.md)
- [Architecture](docs/HLD.md), [implementation](docs/LLD.md) and [database](docs/DATABASE_DESIGN.md)
- [Social graph](docs/SOCIAL_GRAPH_DESIGN.md) and [feeds](docs/FEED_ARCHITECTURE.md)
- [REST and socket reference](docs/API_REFERENCE.md) and [security](docs/SECURITY.md)
