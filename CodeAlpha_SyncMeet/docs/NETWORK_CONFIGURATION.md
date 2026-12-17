# Connectivity
Browsers require localhost or a trusted secure context for capture. Standard local mode uses the Vite proxy at http://localhost:5194 with Node on 4094. Production uses a single HTTPS origin for assets, /api/v1 and /socket.io. Allow WebSocket upgrades, idle timeouts over 60 seconds and an upload body ceiling slightly above MAX_MB.

```mermaid
graph LR
 A[Browser A] -->|binding request| S[STUN]
 S -->|public mapping| A
 A <-->|direct ICE pair| B[Browser B]
 A <-->|relay candidate| T[TURN]
 T <-->|forward encrypted packets| B
```

STUN_URLS and TURN_URLS are comma-separated without spaces. Example TURN_URLS=turn:relay.example.com:3478?transport=udp,turn:relay.example.com:3478?transport=tcp,turns:relay.example.com:5349?transport=tcp. Use a separate public host with stable addresses. Set realm, external-ip or public/private mapping, use-auth-secret, static-auth-secret equal to TURN_SECRET, a valid certificate and key for TLS and synchronized clocks. Allow inbound 3478 UDP/TCP, 5349 TCP for TLS and a matching UDP relay range such as 49160–49200 for the small demo. Forward the same ports through NAT. Open necessary outbound peer traffic while excluding private, link-local, multicast and infrastructure destinations. Rate-limit allocations. A regular HTTP proxy does not provide a TURN relay.

The authorized ICE endpoint generates an expiry and user ID with HMAC-SHA1 credentials valid for eight hours. The shared secret never reaches the browser. Use RELAY_ONLY=true for diagnostics, inspect selected candidate pairs in chrome://webrtc-internals and require relay candidates. Reset to false for normal routing. See the [coturn configuration reference](https://github.com/coturn/coturn/blob/master/examples/etc/turnserver.conf).
