import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { database } from "./db.js";
import { createServer } from "vite";
import mongoose from "mongoose";
if (existsSync("server/.env")) process.loadEnvFile("server/.env");
if (process.env.NODE_ENV === "production")
  throw Error("Use npm start for production");
const db = process.env.MONGODB_URI ? null : await database(true);
process.env.MONGODB_URI ||= db.getUri("shopsphere");
process.env.JWT_SECRET ||= randomBytes(48).toString("hex");
const { server } = await import("../src/server.js");
const { seed } = await import("./seed.js");
await seed(!!db);
const vite = await createServer({ root: "client" });
await vite.listen();
vite.printUrls();
async function stop() {
  server.close();
  await vite.close();
  await mongoose.disconnect();
  await db?.stop();
  process.exit();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
