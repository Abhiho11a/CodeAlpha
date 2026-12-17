# HTTP contract
Base /api/v1. JSON except multipart upload and attachment downloads. Errors use {error:string}. Authentication uses a signed expiring HttpOnly cookie. Meeting IDs are MongoDB ObjectIds. Invitation codes are bearer invitations for authenticated users.

All dates are ISO strings, IDs are strings and arrays use JSON brackets. Unless stated, success is 200 and requests have no body. Send the exact configured Origin for mutations. Authentication, history and host operations use the account cookie. Live means an admitted socket for the requesting account in the specified room. No endpoint accepts roles or sender IDs as authority.

| Method and path | Request | Permission | Result |
|---|---|---|---|
| GET /health | — | public | {ok:true} process liveness |
| POST /auth/register | {name,email,password} | public | User + cookie |
| POST /auth/login | {email,password} | public | User + cookie |
| POST /auth/logout | {} | signed in | 204, all sessions invalidated |
| GET /auth/me | — | signed in | User plus expires in epoch ms |
| PATCH /auth/me | {name,avatar?} | signed in | User |
| POST /meetings | {title?,clientRequestId?} | signed in | 201 Meeting, 200 identical replay, 409 conflicting replay |
| GET /meetings/me | — | signed in | [Meeting plus hostName and participantCount] |
| GET /meetings/code/:meetingCode | — | signed in, valid invitation | Meeting if admissible |

The following paths are relative to /api/v1/meetings/:meetingId.

| Method and path | Request | Permission | Result |
|---|---|---|---|
| POST /join | {meetingCode} | signed in, ID and code match | Meeting preflight only |
| POST /leave | {} | signed in | 204, releases own seat if present |
| POST /end | {} | host | ended Meeting |
| PATCH /settings | {isLocked:boolean} | host | Meeting |
| GET /participants | — | live | [Person] |
| POST /participants/:userId/remove | {} | host, other attendee | Meeting |
| GET /messages | — | live | [Message] latest 100 in order |
| POST /files | multipart field file | live | 201 File |
| GET /files | — | live | [File] unexpired |
| GET /files/:fileId/download | — | live | attachment bytes |
| DELETE /files/:fileId | — | live host or uploader | 204 |
| GET /whiteboard | — | live | Board |
| GET /ice-config | — | live | {iceServers:[{urls:[string],username?,credential?}],iceTransportPolicy:all or relay} |

## Shapes
* User includes id, name (1–50), email (normalized, maximum 254) and optional avatar color iris, rose or mint. Passwords have at least eight characters and at most 72 UTF-8 bytes.
* Meeting includes _id, meetingCode (32 lowercase hex characters), hostId, title (maximum 80), capacity (4), isLocked, status (created, active or ended), optional startedAt and endedAt, createdAt and updatedAt.
* Person includes userId, sid, name, optional avatar, role (host or guest), microphone, camera and sharing booleans.
* Message includes _id, meetingId, senderId, name, clientMessageId (UUID), content (1–2000 trimmed characters), createdAt, updatedAt.
* File includes _id, originalName, uploaderId, name, mimeType, fileSize in bytes, createdAt and expiresAt. Simple ASCII names up to 120 characters with no path components or adjacent dots. See SECURITY_AND_ENCRYPTION.md for formats and limits.
* Board includes meetingId, epoch, revision, objects and optional database timestamps. Objects are documented in WHITEBOARD_PROTOCOL.md. Ignore extra persistence fields like __v.
* Errors use 400 malformed fields, IDs or multipart size violations, 401 invalid session or credentials, 403 disallowed origin or operation, 404 missing resource, 409 full room or duplicate, 410 ended, 413 body or quota limit, 415 invalid type, 423 lock, 429 rate limit, 500 internal failure and 503 unavailable relay configuration. Rate limits default to 300 HTTP requests per minute per IP and 20 combined login/register attempts per minute per IP.
