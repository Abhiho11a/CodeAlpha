import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
export async function database(persist = false) {
  const dbPath = resolve(".data");
  if (persist) mkdirSync(dbPath, { recursive: true });
  return MongoMemoryReplSet.create({
    binary: { version: "8.0.12" },
    instanceOpts: persist ? [{ dbPath, port: 27017 }] : [],
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });
}
