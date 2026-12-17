# Deployment runbook

No external service is required for development. The root .env.example and client/.env.example list supported settings. Use Node 24 from the project root.

|Variable|Purpose|
|---|---|
|NODE_ENV|Set production on the API host|
|MONGODB_URI|Required in production. Use an Atlas URI including database name and a scoped user|
|JWT_SECRET|Required in production. Generate a random secret with at least 32 bytes of entropy|
|CLIENT_ORIGIN|Exact HTTPS frontend origin without trailing slash in production. Defaults to http://localhost:5187|
|PORT|API port from host, default 4087. Adjust Vite proxy if changing locally|
|VITE_API_URL|Public API origin without trailing slash, set at client build time. Empty for same-origin proxy|
|CLOUDINARY_URL|Server only, provider connection string. Otherwise persist uploads/ on a durable volume|
|TRUST_PROXY|Use 1 only behind exactly one trusted terminating proxy|
|CROSS_SITE|true requests SameSite=None. Use only with Secure HTTPS cookies|
|DEMO_PASSWORD, ALLOW_DEMO_SEED|Development fixtures only|

1. Provision a private production database with backups and restricted network access. Configure the Node service from render.yaml, with npm ci --omit=dev and npm run server. Allow long-lived WebSockets. Keep one instance. Configure Cloudinary or a persistent disk before accepting uploads.
2. Build from the root using netlify.toml and VITE_API_URL. Publish client/dist with SPA rewrites. The frontend contains no secrets.
3. Prefer app and api subdomains of the same registrable domain. Separate provider domains need CROSS_SITE=true and can fail where third-party cookies are blocked. Prefer a same-site custom domain or a reverse proxy that supports Socket.IO.
4. Verify /api/v1/health, sign-in across reload, shared deep links, media after restart, two-browser activity delivery and logout. Check the proxy client IP and CORS. Roll back to the previous tested build on regressions. Back up the database and media before migrations.

CI runs lint, integration and UI tests and the production build on push and pull request. It does not publish. Validate cloud settings, quotas, billing, backups and recovery in staging before launch.
