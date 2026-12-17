# MongoDB design

All collections have ObjectId primary keys and timestamps. The schema source is server/src/models/index.js.

|Collection|Values|Indexes beyond primary key|
|---|---|---|
|users|username, email, displayName, passwordHash, avatar, coverImage, bio, role, accountStatus, version|Unique lowercase username and email separately, chronological|
|posts|authorId, content, optional media URL, visibility public, editedAt|Chronological globally and within author|
|comments|postId, authorId, content|Chronological within post|
|likes|userId, postId|Unique pair, chronological within post|
|follows|followerId, followingId|Unique pair, chronological in both directions|
|notifications|recipientId, senderId, type, resourceId, resourceType, isRead|Chronological within recipient and recipient/read state|

Chronological indexes end with descending createdAt and _id. Counts are computed on reads. Post deletion removes related likes, comments, activity and storage. Comment removal leaves historical post-level activity. Profile image replacement releases previous storage. Account deletion is unavailable. Changing accountStatus away from active blocks new authentication and REST access while retaining authored public contributions and relationships. Revoke version and disconnect sessions when administratively disabling access.

Standalone MongoDB writes across collections and storage are nontransactional. Concurrent deletion or a crash can leave orphaned rows or files. Reconcile against live parent IDs and media references after a failure, preserving recent in-flight uploads. For larger installations use replica-set transactions and durable cleanup jobs.
