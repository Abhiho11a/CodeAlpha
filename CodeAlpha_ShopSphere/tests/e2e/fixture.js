import { test as base, expect } from "@playwright/test";
import express from "express";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { appendFileSync, mkdirSync } from "node:fs";
import mongoose from "mongoose";
import { database } from "../../server/scripts/db.js";
import { seed } from "../../server/scripts/seed.js";
import { connect } from "../../server/src/models/index.js";
export { expect };
export const tag = process.env.QA_TAG || "final";
for (const folder of ["logs", "screenshots", "reports"])
  mkdirSync("qa-artifacts/" + folder, { recursive: true });
export function record(data) {
  appendFileSync(
    "qa-artifacts/logs/" + tag + ".jsonl",
    JSON.stringify(data) + "\n",
  );
}
export function identity() {
  return { email: randomUUID() + "@example.test", password: randomUUID() };
}
export const test = base.extend({
  store: [
    async ({ browser }, use, info) => {
      const admin = identity(),
        db = await database(),
        name = "qa_" + randomUUID().replaceAll("-", ""),
        uri = db.getUri(name);
      const root = express(),
        server = root.listen(0, "127.0.0.1");
      try {
        await once(server, "listening");
        const url = "http://127.0.0.1:" + server.address().port;
        expect(uri.startsWith("mongodb://127.0.0.1:")).toBeTruthy();
        Object.assign(process.env, {
          NODE_ENV: "test",
          ORIGIN: url,
          JWT_SECRET: randomUUID(),
          ADMIN_EMAIL: admin.email,
          ADMIN_PASSWORD: admin.password,
          MONGODB_URI: uri,
        });
        delete process.env.TRUST_PROXY_HOPS;
        await connect(uri);
        expect(mongoose.connection.name).toBe(name);
        await seed();
        const { default: app } = await import("../../server/src/app.js");
        root.use((req, res, next) =>
          req.path.startsWith("/api/") ? app(req, res) : next(),
        );
        root.use(express.static("client/dist"));
        root.get("/{*rest}", (req, res) =>
          res.sendFile(resolve("client/dist/index.html")),
        );
        const health = await fetch(url + "/api/v1/health");
        expect((await health.json()).data.ready).toBe(true);
        record({
          browser: info.project.name,
          version: browser.version(),
          url,
          dbPort: mongoose.connection.port,
          health: health.status,
        });
        await use({ url, admin });
      } finally {
        server.close();
        await mongoose.disconnect();
        await db.stop();
      }
    },
    { scope: "worker" },
  ],
  monitor: [
    async ({ context, store }, use, info) => {
      const errors = [];
      function watch(ctx) {
        ctx.on("response", (r) => {
          const path = new URL(r.url()).pathname;
          if (path.startsWith("/api/"))
            record({
              test: info.title,
              method: r.request().method(),
              path,
              status: r.status(),
            });
          if (r.status() >= 500) errors.push(path);
        });
        ctx.on("requestfailed", (r) =>
          record({
            failed: new URL(r.url()).pathname,
            reason: r.failure()?.errorText,
          }),
        );
        ctx.on("page", (p) => {
          p.on("pageerror", (e) => errors.push(e.message));
          p.on("console", (m) => {
            if (["error", "warning"].includes(m.type()))
              record({
                test: info.title,
                console: m.type(),
                message: m.text().split("?")[0].slice(0, 130),
              });
          });
        });
      }
      watch(context);
      await use({ watch, origin: store.url });
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});
export const role = (p, r, name) =>
  p.getByRole(r, {
    name: name === "Cart" ? /^Cart\s*\d+$/ : name,
    exact: typeof name === "string" && name !== "Cart",
  });
export const button = (p, name) => role(p, "button", name).click();
export const link = (p, name) => role(p, "link", name).click();
export async function fill(p, values) {
  for (const [k, v] of Object.entries(values))
    await p.getByLabel(k, { exact: true }).fill(v);
}
export async function login(p, url, u, create = false) {
  await p.goto(url + (create ? "/register" : "/login"));
  await fill(p, {
    ...(create ? { Name: "Mira Rao" } : {}),
    Email: u.email,
    Password: u.password,
    ...(create ? { "Confirm password": u.password } : {}),
  });
  await button(p, create ? "Create account" : "Sign in");
  await expect(role(p, "link", "Account")).toBeVisible();
}
export async function shot(p, key) {
  await p.screenshot({
    path: "qa-artifacts/screenshots/" + tag + "-" + key + ".png",
    fullPage: true,
  });
}
export const shipping = {
  "Phone number": "9000000001",
  "Street address": "18 Demo Lane",
  City: "Pune",
  State: "Maharashtra",
  "PIN code": "411001",
};
