# Socket.IO contract

The initial handshake uses the same HttpOnly JWT and active session as HTTP. The server joins private user and session rooms and schedules disconnect at expiry. Logout disconnects the session's sockets.

- project:join accepts one hexadecimal project ID and optional acknowledgement callback. The server validates the ID, checks membership, joins p:<id>, rechecks membership and acknowledges true or false.
- project:leave accepts a project ID. Arbitrary room names and socket mutations are unsupported.
- After commit, task:created, task:updated, task:moved, task:deleted, comment:created, comment:updated, comment:deleted, member:updated, board:updated, project:updated and invitation events carry projectId and entityId. project:deleted carries projectId.
- notification:new carries a notification ID to u:<recipient>. Membership removal evicts that user's sockets from the project before dispatch. Project deletion clears the room.

The shell joins all accessible projects for live personal summaries. A debounced invalidation reloads active HTTP queries. Reconnect reestablishes rooms and fetches current state. The database retains notifications but socket events have no guaranteed replay. A crash between commit and dispatch can delay refresh until reconnect, focus or reload.

Deploy one process. Multiple replicas would need shared room routing and revocation, a shared rate limiter, and sticky routing for polling transports. Durable event delivery could use a transactional outbox if guaranteed replay becomes necessary.
