import { connect } from "./config/db.js";
import { server, log, app } from "./app.js";
const stop = await connect();
server.listen(process.env.PORT || 4087, () =>
  log.info({ port: server.address().port }, "ConnectSphere listening"),
);
async function shutdown() {
  await app.locals.io.close();
  await stop();
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
