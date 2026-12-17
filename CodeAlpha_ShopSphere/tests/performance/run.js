import { performance } from "node:perf_hooks";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { database } from "../../server/scripts/db.js";
import { seed } from "../../server/scripts/seed.js";
import { Product, Order, User } from "../../server/src/models/index.js";
const db = await database(),
  name = "qa_" + randomUUID().replaceAll("-", ""),
  uri = db.getUri(name);
const report = { samples: [], loads: [] };
let server, base;
async function start() {
  const entry = await import("../../server/src/server.js?run=" + randomUUID());
  server = entry.server;
  if (!server.listening) await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port + "/api/v1/";
  assert.equal(mongoose.connection.name, name);
}
async function stop() {
  if (server?.listening) await new Promise((done) => server.close(done));
  await mongoose.disconnect();
}
function stats(arr) {
  const s = arr.toSorted((a, b) => a - b),
    q = (p) => +s[Math.ceil(p * s.length) - 1].toFixed(2);
  return {
    n: s.length,
    avg: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(2),
    median: q(0.5),
    p95: q(0.95),
    p99: q(0.99),
  };
}
try {
  assert.match(uri, /^mongodb:\/\/127\.0\.0\.1:\d+\/qa_/);
  Object.assign(process.env, {
    MONGODB_URI: uri,
    JWT_SECRET: randomUUID(),
    NODE_ENV: "production",
    ORIGIN: "https://qa.example.test",
    PORT: "0",
    ADMIN_EMAIL: randomUUID() + "@example.test",
    ADMIN_PASSWORD: randomUUID(),
  });
  delete process.env.TRUST_PROXY_HOPS;
  await start();
  await seed();
  const auth = await fetch(base + "auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shop": "1",
      Origin: process.env.ORIGIN,
    },
    body: JSON.stringify({
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    }),
  });
  const cookie = auth.headers.get("set-cookie") || "";
  assert.ok(
    auth.status === 200 &&
      ["Secure", "HttpOnly", "SameSite=Lax"].every((flag) =>
        cookie.includes(flag),
      ),
  );
  assert.equal(
    auth.headers.get("access-control-allow-origin"),
    process.env.ORIGIN,
  );
  report.secureCookie = true;
  const sample = await Product.findOne({ sku: "DEMO-90" }).lean();
  const { _id, ...fields } = sample;
  assert.ok(_id);
  await Product.insertMany(
    Array.from({ length: 965 }, (_, i) => ({
      ...fields,
      sku: "PERF-" + i,
      slug: "running-" + i,
      name: "Running shoe " + i,
    })),
  );
  const pool = { opened: 0, checkedOut: 0, peak: 0 };
  const client = mongoose.connection.getClient();
  client.on("connectionCreated", () => pool.opened++);
  client.on("connectionCheckedOut", () => {
    pool.checkedOut++;
    pool.peak = Math.max(pool.peak, pool.checkedOut);
  });
  client.on("connectionCheckedIn", () => pool.checkedOut--);
  const query = await Product.find({ categoryId: sample.categoryId }).explain(
    "executionStats",
  );
  report.db = {
    ms: query.executionStats.executionTimeMillis,
    examined: query.executionStats.totalDocsExamined,
    returned: query.executionStats.nReturned,
  };
  const paths = [
    "products",
    "products?q=running&sort=low",
    "products?page=50",
    "admin/dashboard",
    "health",
  ];
  async function fetchTimed(path) {
    const start = performance.now();
    const response = await fetch(base + path, {
      headers: { Cookie: cookie.split(";")[0] },
    });
    const { data } = await response.json();
    assert.equal(response.status, 200);
    if (path === "admin/dashboard") assert.equal(data.products, 1000);
    else if (path === "health") assert.ok(data.ready);
    else assert.equal(data.items.length, 12);
    return performance.now() - start;
  }
  for (const path of paths) {
    const arr = [];
    for (let i = 0; i < 10; i++) arr.push(await fetchTimed(path));
    report.samples.push({ path, ...stats(arr) });
  }
  for (const users of [1, 5, 10, 25, 50]) {
    const start = performance.now(),
      cpu = process.cpuUsage(),
      values = [];
    for (let i = 0; i < 2; i++)
      values.push(
        ...(await Promise.all(
          Array.from({ length: users }, (_, j) => fetchTimed(paths[j % 3])),
        )),
      );
    const elapsed = performance.now() - start,
      usage = process.cpuUsage(cpu);
    report.loads.push({
      users,
      ...stats(values),
      rps: +((values.length * 1000) / elapsed).toFixed(1),
      errors: 0,
      rssMB: Math.round(process.memoryUsage().rss / 1048576),
      cpuMs: (usage.user + usage.system) / 1000,
    });
  }
  report.pool = pool;
  assert.equal(await Product.countDocuments(), 1000);
  assert.equal(await Product.countDocuments({ stock: { $lt: 0 } }), 0);
  assert.equal(await Order.countDocuments(), 0);
  await stop();
  await start();
  await fetchTimed("admin/dashboard");
  assert.equal(await User.countDocuments(), 1);
  report.restart = true;
  mkdirSync("qa-artifacts/reports", { recursive: true });
  writeFileSync(
    "qa-artifacts/reports/" + (process.env.QA_TAG || "final") + "-perf.json",
    JSON.stringify(report, null, 2),
  );
} finally {
  await stop();
  await db.stop();
}
