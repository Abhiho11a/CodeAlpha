# System design

```mermaid
flowchart LR
 A[Browser A] -->|JSON and cookie| E[Express API]
 B[Browser B] -->|JSON and cookie| E
 E --> R[Resolve parent chain and membership]
 R --> S[Domain services]
 S -->|Snapshot transaction| M[(MongoDB replica set)]
 M -->|Commit| E
 E -->|After commit| I[Socket.IO]
 I -->|Invalidate queries| A
 I -->|Invalidate queries| B
```

One HTTP server hosts the built React SPA, versioned routes and authenticated sockets. In development Vite proxies the latter two. A single process keeps room membership and rate limits in memory. MongoDB is the durable source of truth. The UI can refetch after missed events.

The application targets internship-scale teams. A project detail read returns a consistent snapshot of all its boards, cards, members and analytics. Project-scoped writes serialize at the project revision. Large teams would benefit from partitioned board revisions, indexed server pagination and smaller snapshots. A separate service is unnecessary for this deployment.
