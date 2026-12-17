# Local implementation report

Verified on Windows with Node 24.19.0 and npm 12.1.0. CodeAlpha Task 2 mandatory features are implemented. The local MongoDB data directory persists between starts. Optional administrator workflows, reporting, dark mode, private profiles and bookmarks were omitted.

|Check|Observed result|
|---|---|
|npm install and npm install -D|Dependencies installed with a root lockfile. npm reported no known vulnerabilities at install time. The bcrypt prebuilt binary worked.|
|npm run seed twice|15 fictional accounts, 60 posts, 75 follows, 180 likes, 60 comments and 60 notifications in the seeded database|
|npm run dev|Verified on localhost ports 5187 and 4087 after port conflicts on 5173 and 4000|
|npm run lint|Passed|
|npm test|13 passed across two files. Nine API tests and four React tests|
|npm run build|Passed. Vite generated client/dist with 481.34 kB JavaScript, 150.41 kB compressed|

Integration tests run against an independent temporary MongoDB 8.0.12 instance. They exercise identity conflicts, login, logout, disabled sessions, CSRF header rejection, public fields, search, post and comment ownership, edits, deletion, likes, follow uniqueness, timeline membership and cursor ties, notification isolation and read authorization, authenticated sockets and invalid subscriptions, image validation, retrieval, removal and replacement.

React Testing Library tests use a stubbed transport for form validation, rejected sign-in, timeline loading, retry and empty state, likes and comment links. One run timed out during registration validation at five seconds. The final suite passed with a 20-second test ceiling. No production code uses simulated responses.

Live checks used the Vite proxy. Demo sign-in, Home, activity and suggestions returned HTTP 200 with 10 posts, four activity items and nine suggestions. Browser inspection covered landing, registration with a separate fictional reviewer, empty Home, following Luna, four resulting posts and sign-out. That reviewer and follow remain in the local development database.

No cloud deployment, external publishing, hosted CI execution, cloud media test, mobile device test or load test was performed. Before deployment review [configuration](DEPLOYMENT.md), [security](SECURITY.md) and the crash recovery limitations in [database design](DATABASE_DESIGN.md).
