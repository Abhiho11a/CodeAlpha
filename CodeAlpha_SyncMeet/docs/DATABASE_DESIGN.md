# MongoDB
The application requests journal acknowledgement on its MongoDB connection. Use journal-capable storage and include commit latency in write performance budgets. A successful journal write does not replace replication or tested backups.

Meeting creation accepts an optional clientRequestId UUID. A partial unique index on (hostId, clientRequestId) applies to string IDs. Existing records without an ID remain valid. Verify this index before accepting concurrent requests. Reuse the UUID only for retries of the same creation intent.

User has unique normalized email, display name, avatar, password hash and session version. Meeting has unique random code, title, hostId, capacity, status, lock and lifecycle times. Participant uses one unique meetingId/userId pair with role, first and last join, leave and removal times. Historical membership never grants live access.
Message deduplicates by meeting, sender and client ID. SharedFile tracks uploader, private object name, type, size, encryption metadata and expiry. Board uses a single bounded snapshot per meeting with monotonic revision and clear epoch. Use Mongoose timestamps. Keep user, history, messages and board until administrative deletion. Delete dependent records and objects before deleting a meeting.
