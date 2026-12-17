# Hosting TaskForge

The included render.yaml targets a single Node service that serves the Vite build, REST and Socket.IO from the same HTTPS origin. No external service has been created. Use this runbook only after approval to publish.

1. Create a production MongoDB replica set or Atlas database. Give the application a dedicated user with read/write privileges on the application database. Restrict network access to the host's outbound addresses. Enable backups and test restoration separately.
2. Store the source in a private repository named CodeAlpha_TaskForge. Exclude local credentials, node_modules, .data and build output. Run the GitHub Actions workflow and inspect its logs.
3. Configure the Render blueprint or equivalent Node 24 web service. Build with `npm ci --include=dev && npm run build`. Start with `npm start`. Keep the repository root as the working directory.
4. Set NODE_ENV to production, MONGO_URI to the private connection string, JWT_SECRET to an independent random secret of at least 32 characters, and CLIENT_ORIGIN to the public HTTPS origin without a trailing slash. Leave VITE_API_ORIGIN empty. Use the injected PORT. Only set PROXY_HOPS to 1 if the trusted reverse proxy is exactly one hop away. Adjust or remove that setting for other topologies.
5. Enable WebSocket upgrades at /socket.io and route /api/v1 and SPA paths to this service. Configure the health probe at /api/v1/health. Do not run demo, db or seed on production. For local hot reload use the README instructions.
6. Verify login, direct navigation to a project URL, invitation acceptance, task movement, live updates and logout in two independent sessions. Inspect the browser for mixed content and origin errors. Check that an unrelated user cannot read the project. Record the deployed revision and health result.
7. To roll back, redeploy the last working revision. Review data compatibility first. Back up before any future schema migration. A code rollback does not undo data changes.

The deployment has no shared socket adapter. Keep a single instance. Hosted CI, external DNS, TLS, provider secrets and public availability require separate verification.
