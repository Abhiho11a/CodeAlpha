# Ordered drawing
The canvas uses 1400 × 800 logical pixels. Points are normalized pairs in [0,1]. Pen and white eraser strokes commit on release or every 200 points. Text commits on placement. Each request carries a UUID, epoch, type, points and optional text, color and width. The server supplies author, meeting, timestamp, next revision and resulting epoch. Duplicate IDs in the current epoch fail. A host-confirmed clear removes all objects and increments the epoch. Older epochs cannot reintroduce deleted work. Export PNG locally before reaching 400 objects. The board then requires a host clear. There is no undo.

```mermaid
sequenceDiagram
 participant A as Artist
 participant S as Room queue
 participant D as MongoDB
 participant B as Viewer
 A->>S: operation with epoch
 S->>S: authorize, validate and sequence
 S->>D: save snapshot
 D-->>S: committed
 S-->>A: accepted or cleared
 S-->>B: accepted or cleared
 B->>S: GET snapshot on open, gap or reconnect
 S-->>B: objects, revision, epoch
```
Listeners attach before the initial fetch. Older snapshots are discarded. Pending local previews are disposable. Retry rejected operations against the refreshed state.
