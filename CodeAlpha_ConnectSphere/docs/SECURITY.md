# Security model

Passwords use bcrypt cost 12. Email and passwordHash are excluded by default. Public projections omit role and session version. Registration accepts no privilege fields. JWTs use HS256 in HTTP-only cookies with an eight-hour expiry. Logout increments a per-user version and disconnects all that user’s sockets. Without a configured development secret sessions expire on restart.

Production uses Secure cookies. Prefer same-site HTTPS hosts and SameSite=Lax. State changes require X-Sphere and reject unrecognized browser origins. Credentialed CORS allows one exact origin. Socket connections verify the cookie and origin, derive rooms server-side, and expire with the token. No client join handler exists.

Authentication allows 12 attempts per minute per IP. Other writes allow 60 per minute per account. Configure proxy trust only after checking topology. The limiter is process-local. Deploy behind TLS and set headers on the static hosting service as well as the API.

Zod allowlists input, queries use explicit fields, search escapes regular expressions, and React renders text. Sharp verifies decoded format against MIME, limits pixels and re-encodes WebP under random IDs. Uploads are public. Errors omit stacks. Keep secrets and MongoDB data out of Git. Before public launch add monitoring, backups, abuse response, recovery flows, upload quotas and an independent security review.
