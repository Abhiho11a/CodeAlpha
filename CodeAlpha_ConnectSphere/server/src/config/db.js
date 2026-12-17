import mongoose from "mongoose";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import "./env.js";
import "../models/index.js";
export async function connect(test = false) {
  let local,
    uri = test ? null : process.env.MONGODB_URI;
  if (!uri) {
    const dbPath = resolve(".data");
    if (!test) mkdirSync(dbPath, { recursive: true });
    const { MongoMemoryServer } = await import("mongodb-memory-server-core");
    local = await MongoMemoryServer.create({
      binary: { version: "8.0.12" },
      instance: test ? {} : { dbPath, storageEngine: "wiredTiger" },
    });
    uri = local.getUri(test ? "sphere_test" : "connectsphere");
  }
  await mongoose.connect(uri);
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  return async () => {
    await mongoose.disconnect();
    await local?.stop({ doCleanup: test });
  };
}
