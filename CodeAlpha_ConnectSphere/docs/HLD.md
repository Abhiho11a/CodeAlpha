# Architecture

```mermaid
flowchart LR
  Browser[React SPA] -->|REST with cookie| API[Express modular monolith]
  API -->|Mongoose| DB[(MongoDB)]
  API -->|Sharp| Storage[Local disk or Cloudinary]
  API -->|after insert| Rooms[Socket.IO]
  Rooms -->|recipient only| Browser
  Browser -->|image URL| Storage
```

One HTTP server owns REST and Socket.IO. Vite forwards both during development. The SPA can ship independently to Netlify. MongoDB is the durable source of identity, edges, posts, comments and events. Redis and background workers are unnecessary at demo scale. Run a single API instance until distributed room delivery and rate limiting are available.
