# Deployment checklist
Deploy from the repository root with Node 24. The templates have not been exercised on hosted infrastructure.

1. Provision a backed-up MongoDB replica set, create a least-privilege application user and limit network access to the API host. A standalone database cannot process checkout transactions.
2. Configure the Render web service from render.yaml. Use MONGODB_URI for the connection string, JWT_SECRET for at least 32 random characters and ORIGIN for the exact public frontend HTTPS origin without trailing slash. PORT defaults to 4000 locally. NODE_ENV=production enables Secure cookies. The API requires an HTTPS origin in production. Set TRUST_PROXY_HOPS only to the verified number of trusted reverse proxies and restrict direct API ingress. Check rate limiting through the deployed proxy.
3. Bootstrap the admin from a trusted shell as described in the README. Keep bootstrap credentials out of the hosting environment afterward. Verify GET /api/v1/health.
4. Replace the example backend host in netlify.toml with the deployed Render URL before building. Deploy client/dist via Netlify. Route /api before the SPA fallback. Keep the browser and API on the same visible origin through the rewrite. Verify forwarding of Origin, Set-Cookie and Cookie, and disable caching of authenticated responses. API_TARGET in client/.env only changes Vite's local proxy destination.
5. Test login, logout, checkout, status updates and direct page refresh over HTTPS. Verify backups, alerting, data retention, asset rights and restore procedures. Use a shared rate-limit store before scaling horizontally. Roll back by restoring the previous build and compatible database snapshot if required.

Local development uses a single loopback MongoDB member. Never expose this database publicly. Production must supply an external URI and a stable secret. No cloud service is provisioned by these files.
