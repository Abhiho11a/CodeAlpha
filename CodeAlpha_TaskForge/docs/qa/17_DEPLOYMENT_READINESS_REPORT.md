# Deployment readiness

The clean installation used the root manifests in a temporary directory. npm ci installed 616 packages and exited 0. npm warned about the ESLint 9 support lifecycle and disabled install scripts for bcrypt and esbuild. The workspace test and build runs exercised the installed binaries. The isolated install itself was an installation check.

The harness starts the production Express app with a generated secret, exact local origin and real database. It exercises /api/v1/health, the root SPA, deep routes, static chunks, API communication and Socket.IO. The Render configuration uses npm ci --include=dev, npm run build, npm start, NODE_ENV=production, generated JWT_SECRET, an externally configured MONGO_URI and CLIENT_ORIGIN and a health probe. The localhost values in Vite and demo launchers are development defaults. Set a public HTTPS origin and verify the actual trusted proxy depth before exposing a hosted instance. Never use demo credentials for deployment.

[Deployment runbook](../DEPLOYMENT.md) covers backups, network restrictions and rollback. No Git push, hosted CI execution, DNS change or deployment was performed. A clean remote deployment and physical-device checks remain unverified. The CodeAlpha_TaskForge_QA.zip archive reflects these changes. CodeAlpha_TaskForge.zip is the preserved earlier version.
