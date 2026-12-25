# CodeAlpha · Full Stack Development

Four independent MERN applications by [Abhiho11a](https://github.com/Abhiho11a). Each folder has its own frontend, server, package lock, tests and setup instructions.

|Task|Project|Features|
|---|---|---|
|01|[ShopSphere](CodeAlpha_ShopSphere/)|Product catalogue, cart, checkout, orders and inventory|
|02|[ConnectSphere](CodeAlpha_ConnectSphere/)|Social profiles, posts, follows, media and live notifications|
|03|[TaskForge](CodeAlpha_TaskForge/)|Project boards, team roles, tasks and activity reports|
|04|[SyncMeet](CodeAlpha_SyncMeet/)|Four-person WebRTC calls, screen sharing, chat, files and shared drawing|

## Local development

Use Node.js 24. Open one project folder and run `npm ci`. Follow its README to configure the local database and environment before running `npm run dev`. Run `npm run build` from that same folder for a production client build. There is no shared package installation or database.

## Deploy four demo services

Each app is deployed separately from this monorepo, with its React frontend on Netlify and its Express API on Render. Both services point at the matching subfolder (`CodeAlpha_ShopSphere`, `CodeAlpha_ConnectSphere`, `CodeAlpha_TaskForge`, `CodeAlpha_SyncMeet`) and are built from the repository, with no CLI deployment.

1. In MongoDB Atlas, allow Render's outbound connections in Network Access and keep the separate database user/URI for each app.
2. On Render, create one free Node Web Service per folder using the root directory, `npm ci --omit=dev` build command and `npm start` / `npm run server` start command from the table in [render.yaml](render.yaml). Set health check path `/api/v1/health`. The root Blueprint can provision the same four services.
3. Supply MongoDB URIs and service-specific settings privately in the Render dashboard. Keep secrets out of commits and client builds.
4. On Netlify, connect each of the four sites to this repository, set its base directory to the matching subfolder, build with `npm run build` and publish `client/dist`. Set `VITE_API_URL` for ConnectSphere and `VITE_API_ORIGIN` for TaskForge and SyncMeet to their Render service origin. ShopSphere proxies `/api/*` to its Render service through `CodeAlpha_ShopSphere/netlify.toml`.
5. Verify each Render `/api/v1/health` endpoint and each Netlify URL. Check sign-in, browser refresh, uploads and live updates. Verify SyncMeet from two networks before sharing its URL.

|Service|Private settings and setup|
|---|---|
|ShopSphere|Render: `MONGODB_URI`, `ORIGIN` (Netlify URL). Netlify proxies `/api/*` to Render so cookies stay first-party. Seed the catalogue/admin separately as described in the project README.|
|ConnectSphere|Render: `MONGODB_URI`, `CLIENT_ORIGIN` (Netlify URL), `CROSS_SITE=true`, `TRUST_PROXY=1`; `CLOUDINARY_URL` for persistent uploads. Netlify: `VITE_API_URL` (Render URL).|
|TaskForge|Render: `MONGO_URI`, `CLIENT_ORIGIN` (Netlify URL), `CROSS_SITE=true`, `PROXY_HOPS=1`. Netlify: `VITE_API_ORIGIN` (Render URL).|
|SyncMeet|Render: `MONGO_URI`, `ORIGIN` (Netlify URL), `CROSS_SITE=true`, `FILE_KEY` (64 hexadecimal characters kept stable), optional S3 settings for persistent files and TURN settings for cross-network calls. Netlify: `VITE_API_ORIGIN` (Render URL).|

These are demo settings. Free Render instances sleep after idle and local disk storage is ephemeral. Use Cloudinary for ConnectSphere uploads and S3 for SyncMeet files if uploads must survive restarts. Cross-site sign-in cookies for ConnectSphere, TaskForge and SyncMeet require a browser that accepts third-party cookies; ShopSphere's Netlify proxy keeps auth first-party. See [Render's free service limits](https://render.com/docs/free) and [Blueprint reference](https://render.com/docs/blueprint-spec).
