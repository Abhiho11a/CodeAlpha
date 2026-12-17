# Component ownership
React Router gates views through the current account query. React Hook Form and Zod validate credentials. The lobby owns independent tracks. useRoom owns Socket.IO, a generation counter to discard stale configuration responses, a pre-configuration signalling queue and a Mesh instance. Mesh serializes SDP and ICE handling per peer. Share restores camera state on stop. Chat, Files and Board subscribe only to the active socket.

Express authenticates before dispatch. Controller input passes through schemas or explicit allowlists. The presence service chains per-room promises and removes resolved queues. Admission, board commits, host changes, file mutations and departures share that queue. Signalling takes a synchronous membership check and routes directly to one socket. A socket also has an admission guard across different room queues.

A REST join is a preflight. Only room:join takes a seat. Created rooms become active at first admission. Empty rooms remain active and reopenable until ended by the host. Duration measures elapsed time between first join and end, including gaps. Host departure never promotes another user. Host can return through a locked invitation. Disconnect removes in-memory presence before updating durable attendance. After abrupt server loss historical present flags may lag and never grant access.

```mermaid
stateDiagram-v2
 [*] --> Created
 Created --> Active: first admission
 Active --> Active: leave or rejoin
 Active --> Ended: host ends
 Created --> Ended: host cancels
 Ended --> [*]
```
