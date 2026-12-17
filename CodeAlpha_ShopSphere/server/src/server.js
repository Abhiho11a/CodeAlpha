import app, { log } from "./app.js";
import { connect } from "./models/index.js";
if (
  process.env.NODE_ENV === "production" &&
  !/^https:\/\/[^/]+$/.test(process.env.ORIGIN || "")
)
  throw Error("Configure a public HTTPS ORIGIN without a trailing slash");
if (!process.env.MONGODB_URI || !(process.env.JWT_SECRET?.length >= 32))
  throw Error("Configure MONGODB_URI and JWT_SECRET (32+ characters)");
await connect(process.env.MONGODB_URI);
export const server = app.listen(Number(process.env.PORT || 4000), () =>
  log.info("API listening"),
);
