# SyncMeet discovery
CodeAlpha Task 4 is a real-time communication app. The six minimum capabilities are account authentication, multi-user calls, display sharing, private files, encryption and collaborative drawing/writing. All have implementation paths. Verification is tracked separately.

The single root npm package builds client/src/main.jsx with React 19, Vite 7, Tailwind 4, React Router, TanStack Query, Hook Form and Zod. BrowserRouter covers /, /login, /register, /profile, /dashboard, /history, /create, /join, /meet/:code and the fallback. The last six named screens require login. The lobby and active meeting share a route.

server/src/index.js binds Express 5 and Socket.IO 4. Cookie auth uses bcrypt, expiring JWTs and account versions. Creator is host. Live seats are serialized per room. A four-person WebRTC mesh uses SDP and ICE with optional STUN/TURN. MongoDB users own meetings. Participants link users to meetings. Messages reference sender and meeting, sharedfiles reference uploader and meeting and boards hold a bounded snapshot per meeting. Local or S3 ciphertext is stored separately.

Reviewed README, assignment, design, API, deployment, CI, existing tests and CODEX_TEST_AUDIT_REPORT.md. Treat the prior eight findings as hypotheses. No Git metadata is present. There is no administrator, billing, catalog, project board or social feed. The previous reports do not count toward this run.
