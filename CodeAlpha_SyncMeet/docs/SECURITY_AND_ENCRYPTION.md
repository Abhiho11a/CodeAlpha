# Trust and encryption
Deploy only behind HTTPS and WSS. Plain HTTP is for local development on loopback. Use an exact frontend origin without trailing slash, credentialed CORS and matching Origin checks on state-changing requests and socket handshakes. A single trusted reverse proxy must overwrite forwarded headers. Restrict direct access to Node. Helmet sets security headers. React renders text without HTML injection. Only validated primitives enter queries.

bcrypt uses cost 12 with a 72-byte input ceiling. JWTs use HS256 with eight-hour expiration in HttpOnly SameSite=Lax cookies, Secure in production. Logout increments the account version and disconnects all its sockets. Keep one shared account per person, use distinct browser profiles for demos. Tokens are bearer credentials. Protect the host and use a secrets manager. Change JWT_SECRET to invalidate sessions. Rotate FILE_KEY only after re-encrypting or expiring old files. Retain encrypted key backups separately.

WebRTC uses DTLS-SRTP between browsers, including when TURN forwards packets. Signalling is trusted and can see SDP, ICE addresses and meeting metadata. Peers can learn network addresses unless relay-only mode is enabled. There is no application-level end-to-end encryption or independent identity verification. The API sees plaintext files and chat. MongoDB stores chat, boards and metadata as application-readable records. Use a TLS MongoDB connection with least-privilege credentials and encrypted storage and backups in production. Local MongoDB files need OS disk encryption for equivalent protection. See [WebRTC security architecture](https://www.rfc-editor.org/rfc/rfc8827.html).

```mermaid
flowchart LR
 U[Live member] -->|multipart| A[Membership and file validation]
 A --> E[AES-256-GCM]
 E --> P[Private local or S3 ciphertext]
 E --> M[MongoDB IV and tag]
 P --> V[Verify tag and decrypt]
 M --> V
 V -->|recheck seat and attach| D[Authorized browser]
```
Each file uses a random 96-bit IV, a random 192-bit storage key as authenticated data and an authentication tag. The 32-byte encryption key stays on the backend. No static storage route exists. Downloads are attachment-only octet streams with nosniff. Require matching extension, MIME and signatures or UTF-8 text. This is not malware scanning. Apply malware scanning before wider distribution. Defaults are 10 MiB per file, 50 MiB and 100 objects per meeting. Multipart buffering consumes memory. Limit concurrent uploads and bodies at the proxy.

Downloads expire after 24 hours by default. A startup and ten-minute sweep removes up to 200 expired files per pass. Keep the process running to perform cleanup. Run periodic orphan reconciliation by comparing private object names with SharedFile.storageKey after a grace period for unfinished uploads. Configure bucket lifecycle and noncurrent-version removal. Ended rooms lose access immediately. Retain history, chats, boards and accounts until operator deletion. Set a legal retention period before public deployment. Restrict database, bucket, logs and backups to authorized administrators. Exclude invite URLs, cookies and signal bodies from proxy and observability logs.

Invitations are reusable 128-bit random codes. Any signed-in holder may join an open room until locked, removed, ended or full. Do not expose links publicly. A host lock stops new admissions. Existing participants retain their current access. A disconnected guest cannot re-enter a locked room. Moderation cannot prevent a recipient copying downloaded data or recording their device.
