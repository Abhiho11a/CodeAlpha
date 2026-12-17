# Security review

## Implemented boundaries

- bcrypt with cost 12 hashes passwords. Registration validates length and the 72-byte limit. Password hashes and invitation hashes are excluded from normal reads.
- JWTs use HS256 with an eight-hour lifetime and an expiring session record. Cookies are HttpOnly, SameSite Lax and Secure in production. Logout deletes the current session. Set a strong, unique JWT_SECRET for each environment.
- Helmet sets response headers. Write requests require a custom header and reject supplied origins outside CLIENT_ORIGIN. Credentialed CORS and socket origins use that allowlist. Serve the SPA and API together. Avoid wildcard origins.
- Login and registration share a per-IP budget of 40 per 15 minutes. The API budget is 600 per minute per IP in one process. Configure proxy trust to match the verified ingress path.
- Object IDs, role choices, write bodies and filter values are validated. Queries use explicit fields. React renders user content as text. JSON bodies are limited to 32 KiB. Structured error logs omit cookies, request bodies, tokens and database URIs.
- Authorization resolves comment → task → board → project and then checks the current membership, plus operation-specific permissions. Private notification mutations include recipientId. The server enforces the permissions matrix independently of browser controls.
- Invitations use a random 256-bit secret, SHA-256 storage, seven-day expiry and an authenticated email match. The browser reads the URL fragment into session storage and replaces the navigation entry. Share links privately. Revoke and reissue lost links. No email ownership verification or password reset service is configured.

## Operational limits

The demo's local MongoDB and common demo password are for private development. Never expose the database port, seed real tenants or deploy the demo launcher. Use TLS, least-privilege database access, backups and managed secrets for hosted use. Rotate JWT_SECRET to invalidate future handshakes and restart the service to disconnect existing sockets. Keep secrets and .data out of source control.

The tests exercise specific isolation, role, session and conflict cases. They do not constitute an independent penetration test, dependency audit or load test.
