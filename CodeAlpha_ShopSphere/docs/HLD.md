# System architecture
```mermaid
flowchart LR
 Browser[React Router + Query] -->|JSON and HttpOnly cookie| Proxy[Vite or Netlify]
 Proxy --> Express[Express 5 modular API]
 Express --> Services[Domain services]
 Services --> Mongoose --> Replica[(MongoDB replica set)]
 Browser --> Assets[Local catalogue images]
```
Use Node 24, Vite 7 and Mongoose 9. A single public origin simplifies cookie security. The API is stateless apart from MongoDB. Query caches are isolated by account changes. A single replica member supports development transactions but offers no redundancy.

