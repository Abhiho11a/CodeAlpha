# System boundaries
A single Node process owns live membership and serializes mutations per meeting. MongoDB owns durable records. The browser handles capture, rendering and the full mesh. The API also serves the compiled SPA behind a TLS proxy.
```mermaid
graph LR
 A[Browser A] <-->|DTLS-SRTP| B[Browser B]
 B <--> C[Browser C]
 A <--> C
 A <-->|HTTPS and WSS| N[Express and Socket.IO]
 B <--> N
 C <--> N
 N --> MongoDB
 N --> PrivateStorage
```
Four peers require six connections, three uploads per sender. Larger rooms need an SFU such as mediasoup or LiveKit. Multiple backend replicas require coordinated admission, revocation, ordering and distributed socket routing.
