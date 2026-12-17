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

[Deploy with Render](https://render.com/deploy?repo=https://github.com/Abhiho11a/CodeAlpha) using the **root** [Blueprint](render.yaml). The nested deployment examples are for standalone setups. The root Blueprint builds one web service per folder, each serving the React site and API at the same origin. Render supplies the public URL at runtime. The four service definitions request the free plan. Review availability and any external provider costs before provisioning.

1. Connect this repository to Render and select the root render.yaml on main. Review all four service names.
2. Supply MongoDB URIs in the Render dashboard. Give each app a different database name and a separate database user restricted to that database. Use a replica set for ShopSphere checkout. Allow the selected Render region's outbound addresses in your database network settings.
3. Enter the service-specific settings below privately. Keep secrets out of commits and client builds. The Blueprint generates a different JWT secret for each app.
4. After deployment, open each service URL and its `/api/v1/health` endpoint. Check sign-in, browser refresh, uploads and live updates. Verify SyncMeet from two networks before sharing its URL.

|Service|Private settings and setup|
|---|---|
|ShopSphere|MONGODB_URI. Provision an administrator once using the project's admin-only seed command with private ADMIN_EMAIL and ADMIN_PASSWORD settings. Populate the catalogue through the admin UI.|
|ConnectSphere|MONGODB_URI and CLOUDINARY_URL for persistent image uploads.|
|TaskForge|MONGO_URI. Create an account and start a project.|
|SyncMeet|MONGO_URI, FILE_KEY (64 random hexadecimal characters, retained across deployments), S3_BUCKET, AWS_REGION, AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY scoped to private file storage. Configure STUN_URLS, TURN_URLS and TURN_SECRET for cross-network calls as described in the [network guide](CodeAlpha_SyncMeet/docs/NETWORK_CONFIGURATION.md).|

These are demo settings. Free instances can sleep and restart. A restart interrupts active calls. For reliable calls use one persistent SyncMeet instance with a configured relay. See [Render's free service limits](https://render.com/docs/free) and [Blueprint reference](https://render.com/docs/blueprint-spec). The files here describe deployment configuration and do not imply that live sites have been provisioned.
