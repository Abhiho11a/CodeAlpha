# SyncMeet
**Meet. Connect. Collaborate.**

CodeAlpha Full Stack Development Internship · Task 4 · CodeAlpha_SyncMeet

An authenticated, four-person WebRTC meeting app built with React, Vite, Tailwind CSS, Express, MongoDB and Socket.IO. Supports microphone and camera selection, screen presentation, private encrypted uploads, a shared canvas, chat, moderation and meeting history. Media runs between browsers over WebRTC. No recording.

## Start locally

Use Node.js 24 with npm, Chrome and a modern OS supported by MongoDB. Run commands from this directory. In PowerShell use npm.cmd if script execution is restricted.

```sh
npm ci
npm run setup
npm run dev
```

Open **http://localhost:5194** using that exact hostname for the Origin check. Node listens on 4094. Vite proxies /api and /socket.io. Create a meeting and copy its link into a different browser profile with a second account. Open the [user guide](docs/USER_GUIDE.md) or [demo script](docs/DEMO_SCRIPT.md).

Setup writes random secrets to server/.env once. Never commit it. By default a development mongod uses .private/db on disk. Its first run may require a large binary download. If a local executable is available, set MONGOMS_SYSTEM_BINARY to its absolute path in server/.env. For an already running MongoDB, set MONGO_URI instead. Tests always start isolated MongoDB instances. Optional infrastructure and production TLS configuration are in [deployment](docs/DEPLOYMENT.md). No paid services are needed for local calls.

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

