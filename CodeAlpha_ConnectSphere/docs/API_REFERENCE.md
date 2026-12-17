# REST API v1

Prefix /api/v1. Send JSON except for image forms. Include cookies and X-Sphere header with value 1 on every mutation. Browser Origin must match CLIENT_ORIGIN. Only health, login and registration are anonymous. Successful requests return HTTP 200 with JSON. IDs are 24 hex digits. Times serialize as ISO UTC. Empty mutation bodies are allowed where no fields are listed.

List responses contain items and next. Supply limit (1–30, default 10) and URL-encoded cursor equal to the preceding next value. Null next ends traversal. Order is newest first. Search q is literal, trimmed, case-insensitive, 1–64 characters.

|Method and route|Input and authority|Result|
|---|---|---|
|GET /health|None|ok boolean|
|POST /auth/register|email, password, username, displayName|Session cookie and self|
|POST /auth/login|email, password|Session cookie and self|
|GET /auth/me|Session|Self|
|POST /auth/logout|Session|ok, all sessions revoked|
|GET /users/search|q matches username or displayName|Member list with following flag|
|GET /users/suggestions|None|Member list excluding self and followed users|
|GET /users/:username|Handle|Member with posts, followers, followingCount and following boolean|
|PATCH /users/me|Own displayName, bio, multipart avatar and coverImage, all optional|Self|
|GET /users/:userId/followers or /users/:userId/following|User ID|Member list with following flag|
|PUT or DELETE /users/:userId/follow|Another active member|following boolean|
|POST /posts|content or multipart media or both|Post|
|GET /posts/:postId|Post ID|Enriched post|
|PATCH /posts/:postId|Author, content, existing image retained|Post|
|DELETE /posts/:postId|Author|ok|
|GET /users/:userId/posts|Author ID|Enriched post list|
|GET /feed/home|Viewer and followed users|Enriched post list|
|GET /feed/explore|Optional q searches all post text|Enriched post list|
|GET /posts/:postId/comments|Post ID|Comment list with author|
|POST /posts/:postId/comments|content|Comment|
|PATCH /comments/:commentId|Author, content|Comment|
|DELETE /comments/:commentId|Author|ok|
|PUT or DELETE /posts/:postId/like|Post ID|liked boolean and likes count|
|GET /posts/:postId/likes|Post ID|Member list with following flag|
|GET /notifications|Recipient only|Notification list with author and top-level unread count|
|PATCH /notifications/:notificationId/read|Recipient only|ok|
|PATCH /notifications/read-all|Viewer’s activity only|ok|

## Shapes and limits

- Self has _id, username, displayName, bio and optional avatar and coverImage URLs. Member adds createdAt. Username is normalized lowercase, 3–25 ASCII letters, digits or underscores, excluding me, search and suggestions. Email up to 254 characters. Password at least 8 characters and up to 72 UTF-8 bytes. Display name 1–50, bio up to 240.
- Post has _id, authorId, content up to 2000 characters, optional media URL, visibility, createdAt, updatedAt and optional editedAt. Enrichment adds author, likes, liked and comments count. Comment has _id, postId, authorId, content (1–500), createdAt and updatedAt.
- Notification has _id, recipientId, senderId, type (follow, like, comment), resourceType (user or post), resourceId, isRead, createdAt and updatedAt. Socket events notification:new carry a saved notification. notification:read signals a refetch.
- One JPEG, PNG or WebP per image field, up to 5 MiB and 24 million pixels each. JSON bodies up to 32 KiB.
- Errors have a string error field. 400 covers invalid input and self-follow, 401 invalid session or credentials, 403 ownership or CSRF, 404 unavailable resource, 409 unique conflict, 413 upload limits or oversized body, 429 rate limit, 500 unexpected failure.
