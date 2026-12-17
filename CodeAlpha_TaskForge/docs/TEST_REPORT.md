# Local verification · 14 December 2026

Environment was Windows, Node 24.19.0, npm 12.1.0, Vitest 4.1.12, Vite 7.3.8 and MongoDB 8.0.12. Integration runs start a real isolated one-node replica set. Browser verification uses Playwright Core with installed headless Chrome.

| Command | Observed result |
|---|---|
| npm run lint | Passed, no ESLint findings |
| npm test | 32 passed in 2 files, 0 failed |
| npm run build | Passed, 3008 modules transformed, main bundle 487.14 kB before gzip |
| npm run smoke | Passed separate two-browser scenario using the production build |
| npm ci --dry-run --offline --no-audit --no-fund | Lockfile dry run up to date |
| npm run demo | Local seeded preview started, health returned ok true |

The 25 server tests include a pure summary test and HTTP, database and Socket.IO integration cases. The 7 React-side tests cover login, project submission, task assignment, select movement, optimistic ordering, comments and loading/error recovery. The separate Chrome scenario verified seeded login at 1440 and 390 pixels, viewport fit, discussion, synchronized movement, rendering analytics, pointer drag, project creation, invitation acceptance and assigned-task delivery. Screenshots in this folder show fictional seed records.

Security checks include protected endpoints, missing custom headers, invalid credentials, logout, inaccessible project resources and notifications, email and token matching, stale invitations, repeated acceptance, role escalation, assignment scope, comment ownership, socket revocation and conflicting task edits. A simultaneous write case required exactly one success and one 409.

Earlier local runs exposed a Chrome selector mismatch, two React test setup mismatches and a formatting lint violation. They were corrected before the passing run. The separate development processes initially hit occupied ports and sandbox loopback isolation. Defaults moved to 5183 and 4083. The single-command demo was independently verified. A subsequent Vite and API check on the new ports returned 200 for the page, React entry point and proxied health endpoint.

Vite reported ignored PURE annotations in Zod. npm warned about blocked install scripts for bcrypt and esbuild. Both worked with the installed binaries. The install check was a dry run, not a fresh CI environment. Hosted deployment, GitHub Actions, full accessibility certification, high-volume load, independent security audit and every browser combination remain unverified.
