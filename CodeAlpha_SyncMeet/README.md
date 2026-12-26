# SyncMeet · Browser video meetings

**CodeAlpha Full Stack Development Internship · Task 4**

[Live application](https://codealpha-syncmeet.netlify.app/) · [API health](https://syncmeet-5wbg.onrender.com/api/v1/health) · [User guide](docs/USER_GUIDE.md) · [API reference](docs/API_REFERENCE.md) · [Site administration](#site-administration)

An authenticated, four-person WebRTC meeting app built with React, Vite, Tailwind CSS, Express, MongoDB and Socket.IO. Supports microphone and camera selection, screen presentation, private encrypted uploads, a shared canvas, chat, moderation and meeting history. Media runs between browsers over WebRTC. No recording.

## Get the project

Clone once. If you already have the repository, enter the project directory directly. Each project has its own npm scripts, lockfile and configuration.

```sh
git clone https://github.com/Abhiho11a/CodeAlpha.git
cd CodeAlpha/CodeAlpha_SyncMeet
```

## Start locally

Use Node.js 24 with npm, Chrome and a modern OS supported by MongoDB. Run commands from this directory. In PowerShell use npm.cmd if script execution is restricted.

```sh
npm ci
npm run setup
npm run dev
```

Open **http://localhost:5194** using that exact hostname for the Origin check. Node listens on 4094. Vite proxies /api and /socket.io. Create a meeting and copy its link into a different browser profile with a second account. Open the [user guide](docs/USER_GUIDE.md) or [demo script](docs/DEMO_SCRIPT.md).

Setup writes random secrets to server/.env once. Never commit it. By default a development mongod uses .private/db on disk. Its first run may require a large binary download. If a local executable is available, set MONGOMS_SYSTEM_BINARY to its absolute path in server/.env. For an already running MongoDB, set MONGO_URI instead. Tests always start isolated MongoDB instances. Optional infrastructure and production TLS configuration are in [deployment](docs/DEPLOYMENT.md). No paid services are needed for local calls.

## Test a meeting with two people

1. Sign in and choose **/create**. Grant camera and microphone permissions. Share the meeting link privately.
2. Sign in with a different account in a second browser profile. Open **/meet/:code** using the real invitation code or use **/join**. Use headphones to avoid feedback.
3. Test mute, camera switching and screen sharing. Send a chat message, draw on the shared board and exchange a small test file.
4. Lock the meeting and check admission from another account. End the meeting and review **/history**.

### What travels over each connection

| Channel | Responsibility |
| --- | --- |
| HTTPS | Account sessions, meeting records, host actions and file transfers |
| Socket.IO | Room membership, WebRTC signalling, chat, presentation state and canvas updates |
| WebRTC | Audio, video and shared screens between peers |

Authenticated HTTP writes require the configured browser origin. Live operations also check room presence. Treat invitation codes as private. The [presence service](server/src/services/presence.js) tracks connected members in memory. The [file controller](server/src/controllers/files.js) handles upload metadata and access checks.

## Site administration

Open the [separate dashboard](https://codealpha-syncmeet.netlify.app/control/) with the operator username `admin` and this deployment's private password. Regular app accounts cannot open the management API.

Review meetings, participants and message and file metadata. Lock, unlock or end active meetings. The dashboard excludes chat bodies, file contents and media streams.

Operators can search accounts, suspend or restore access, revoke sessions and pause registration. The activity view refreshes every 30 seconds on its first page while visible. It shows recorded API actions, actor IDs when available, outcomes and administrative changes. Events expire after 90 days. Earlier activity cannot be reconstructed from this log.

### Configure a new deployment

1. Generate a unique password in a password manager. Keep it within bcrypt's 72-byte limit.
2. Generate a bcrypt hash locally with bcryptjs using cost 12. Store the hash as `SITE_ADMIN_HASH` in the backend environment and redeploy. Keep plaintext and hashes out of Git and client build variables.
3. Confirm that sign-in works at **/control/** and that signing out blocks access. Admin sessions last one hour. Rotating the hash invalidates existing sessions.

The [controller](server/src/control.js) enforces session checks and the [site policy](server/src/control-policy.js) defines the available operations. The [dashboard](client/public/control/index.html) calls **/control-api/** on its own origin. For local admin development, add a development proxy for that prefix to port 4094 and use the configured browser origin. The default Vite proxy does not forward it.

## Deploy independently

| Component | Configuration |
| --- | --- |
| Netlify | Base directory `CodeAlpha_SyncMeet`, build `npm run build`, publish `client/dist` |
| Render | Same project root, Node 24, `npm ci --omit=dev`, then `npm start` |
| Database | Set `MONGO_URI` to a dedicated MongoDB database |
| Authentication | Set a strong private `JWT_SECRET` and set `ORIGIN` to the exact frontend origin without a trailing slash |
| Health check | [GET /api/v1/health](https://syncmeet-5wbg.onrender.com/api/v1/health) on the backend |

Use the [monorepo Render configuration](../render.yaml) for the split deployment. For separate Netlify and Render domains, enable CROSS_SITE=true over HTTPS. Browser restrictions on third-party cookies can affect sign-in. Check the **/control-api/** destination in [netlify.toml](netlify.toml) when moving services.

Set VITE_API_ORIGIN to the Render origin. Preserve FILE_KEY across deployments so stored files remain readable. Configure durable storage using S3_BUCKET and AWS_REGION or a persistent STORAGE_DIR. MAX_MB, ROOM_MB and RETENTION_HOURS govern upload limits and retention. Configure STUN_URLS and, when needed, TURN_URLS and TURN_SECRET for relay access.

## Troubleshooting

If chat works but media fails, check device permissions and test TURN connectivity between different networks. A working signalling connection alone does not establish the media path.

If writes fail with 403, compare the browser origin with `ORIGIN`, including scheme and port. For a 503 on the admin sign-in page, check that the running backend has SITE_ADMIN_HASH and inspect its health endpoint.

## Verify
```sh
npm run lint
npm test
npm run build
npm run e2e
```

The browser suite uses the compiled client, installed Chrome and test media devices. Port 4180 must be free. CI uses Playwright Chromium. For local single-origin serving after building, set ORIGIN=http://localhost:4094, stop dev and run npm start. Restore the previous origin for Vite.

## Design and operational limits
- [Requirements](docs/REQUIREMENTS.md) · [Traceability](docs/REQUIREMENTS_TRACEABILITY.md) · [Automated results](docs/TEST_REPORT.md) · [Manual checks](docs/MANUAL_TEST_CHECKLIST.md)
- [High-level design](docs/HLD.md) · [Component design](docs/LLD.md) · [Database](docs/DATABASE_DESIGN.md)
- [REST](docs/API_REFERENCE.md) · [Socket events](docs/SOCKET_EVENTS.md) · [Signalling](docs/SIGNALLING_PROTOCOL.md) · [WebRTC](docs/WEBRTC_ARCHITECTURE.md) · [Whiteboard](docs/WHITEBOARD_PROTOCOL.md)
- [Encryption and trust](docs/SECURITY_AND_ENCRYPTION.md) · [Networking](docs/NETWORK_CONFIGURATION.md) · [Troubleshooting](docs/TROUBLESHOOTING.md)

Use one authoritative backend process. A four-person mesh has six peer connections. TURN may be necessary across networks. Chat and board state are readable by the server. The backend controls file keys. Do not claim application-wide end-to-end encryption. HTTPS, production data protection, TURN, physical devices and cross-network operation need separate verification.

## QA and regression testing

See the [latest QA report](docs/qa/18_FINAL_QA_REPORT.md) and [reproduction instructions](docs/qa/06_TEST_PLAN.md). The original CODEX_TEST_AUDIT_REPORT.md records the pre-repair state. After setup and a production build, run `npm test`, `npm run e2e` and `npm run qa`. The extended suite requires Playwright browser dependencies and a disposable local MongoDB instance. Keep generated qa-artifacts private.
