# Request lifecycle

1. Express applies response headers, CORS and a mutation header check. Login and registration share a limiter. Other routes resolve a cookie to an active user.
2. Router parameters validate ObjectIds. Controllers parse allowed body fields, load target records and compare authors. Multer buffers only declared fields. Sharp decodes and rewrites images before storage.
3. A relationship upsert returns an insertion count. Only a new edge produces an event. Comments use a fresh record per submission. Self events are skipped.
4. The notification controller saves before emitting. The SPA refreshes activity on connect, event or polling. Reads update all recipient tabs.
5. Query keys contain the full path and search string. Query mutations invalidate cached lists and details. Authentication changes clear other member data. Router protects signed-in screens and preserves shared post paths through login.

Controllers map resource operations to services. Models define indexes. The page helper applies compound boundaries before projecting responses. The client separates page composition, reusable components, session context, feature forms and network hooks.
