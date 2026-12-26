import express from "express";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { sections, change, disconnect, site } from "./control-policy.js";

const { Schema } = mongoose;
const auditSchema = new Schema({
  at: { type: Date, default: Date.now, expires: "90d" },
  actor: String,
  action: String,
  target: String,
  status: Number,
  ms: Number,
});
auditSchema.index({ at: -1, _id: -1 });
const Audit = mongoose.model("SiteAudit", auditSchema);
const Preferences = mongoose.model(
  "SitePolicy",
  new Schema({ _id: String, closed: Boolean }),
);
const Session = mongoose.model(
  "SiteAdminSession",
  new Schema({
    _id: String,
    expires: { type: Date, expires: 0 },
    credential: String,
  }),
);
const digest = (value) => createHash("sha256").update(value).digest("hex");
const lifetime = 3600000;
const prod = process.env.NODE_ENV === "production";
const cookie = prod ? "__Host-site-admin" : "site-admin";
const options = { httpOnly: true, sameSite: "strict", secure: prod, path: "/" };
const validId = (x) => typeof x === "string" && /^[a-f0-9]{24}$/i.test(x);
const refuse = (res, status, error) => res.status(status).json({ error });
const fields = {
  activity: "at actor action target status ms",
  users: "name displayName username email accountStatus role createdAt",
  ...sections,
};
function collection(k) {
  return k === "activity"
    ? Audit.collection
    : mongoose.connection.db.collection(k);
}
export function audit(action, actor, target, status = 200, ms) {
  // Store action names and identifiers only, never request contents or raw URLs.
  return Audit.create({
    at: new Date(),
    actor: actor || "Guest",
    action,
    target,
    status,
    ms,
  }).catch(() => console.error("Activity log write failed"));
}
export function control(app, origin, io) {
  const origins = Array.isArray(origin) ? origin : [origin];
  app.use("/api/v1", (req, res, next) => {
    if (req.method !== "OPTIONS" && req.path !== "/health") {
      const start = Date.now();
      res.once("finish", () => {
        const route = req.route?.path;
        const prefix =
          site === "SyncMeet" &&
          typeof route === "string" &&
          req.originalUrl.startsWith("/api/v1/meetings")
            ? "/meetings"
            : "";
        const label = typeof route === "string" ? prefix + route : "unmatched";
        const target = req.originalUrl.split("?")[0].split("/").find(validId);
        audit(
          req.method + " " + label,
          req.user?.id || res.locals.actor,
          target,
          res.statusCode,
          Date.now() - start,
        );
      });
    }
    next();
  });
  app.post("/api/v1/auth/register", async (req, res, next) => {
    if (await Preferences.exists({ _id: site, closed: true }))
      return refuse(
        res,
        403,
        "Registration is paused by the site administrator.",
      );
    next();
  });
  const api = express.Router();
  app.use("/control-api", api);
  api.use(
    (req, res, next) => {
      res.set({
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
      });
      if (prod && !req.secure) return refuse(res, 403, "HTTPS required");
      if (
        req.get("X-Site-Control") !== "1" ||
        (req.method !== "GET" && !origins.includes(req.get("Origin")))
      )
        return refuse(res, 403, "Open the administrator page on the site.");
      if (!process.env.SITE_ADMIN_HASH)
        return refuse(res, 503, "Administrator access is not configured.");
      next();
    },
    cookieParser(),
    express.json({ limit: "2kb" }),
  );
  api.post(
    "/login",
    rateLimit({
      limit: 8,
      windowMs: 900000,
      skipSuccessfulRequests: true,
      handler: (req, res) => {
        audit("Admin login limited", "Guest", null, 429);
        refuse(res, 429, "Try again in 15 minutes.");
      },
    }),
    async (req, res) => {
      const { username, password } = req.body || {};
      const hash = process.env.SITE_ADMIN_HASH;
      if (
        typeof password !== "string" ||
        !password ||
        Buffer.byteLength(password) > 72 ||
        !(await bcrypt.compare(password, hash)) ||
        username !== "admin"
      ) {
        await audit("Admin login", "Guest", null, 401);
        return refuse(res, 401, "Incorrect administrator credentials.");
      }
      const token = randomBytes(32).toString("hex");
      if (req.cookies[cookie])
        await Session.deleteOne({ _id: digest(String(req.cookies[cookie])) });
      await Session.create({
        _id: digest(token),
        expires: new Date(Date.now() + lifetime),
        credential: digest(hash),
      });
      await audit("Admin login", "admin");
      res
        .cookie(cookie, token, { ...options, maxAge: lifetime })
        .json({ site });
    },
  );
  api.use(async (req, res, next) => {
    const token = req.cookies[cookie];
    const session =
      typeof token === "string" &&
      (await Session.findOne({
        _id: digest(token),
        expires: { $gt: new Date() },
        credential: digest(process.env.SITE_ADMIN_HASH),
      }));
    if (!session) {
      return refuse(res, 401, "Please sign in again.");
    }
    res.locals.sid = digest(token);
    res.locals.expires = session.expires;
    next();
  });
  api.post("/logout", async (req, res) => {
    await Session.deleteOne({ _id: res.locals.sid });
    await audit("Admin logout", "admin");
    res.clearCookie(cookie, options).json({ ok: true });
  });
  api.get("/summary", async (req, res) => {
    const counts = {};
    await Promise.all(
      Object.keys(fields).map(async (k) => {
        counts[k] = await collection(k).countDocuments();
      }),
    );
    const cutoff = new Date(Date.now() - 86400000);
    const [recent, errors, policy] = await Promise.all([
      Audit.countDocuments({ at: { $gte: cutoff } }),
      Audit.countDocuments({ at: { $gte: cutoff }, status: { $gte: 500 } }),
      Preferences.findById(site),
    ]);
    res.json({
      site,
      counts,
      sections: Object.keys(fields),
      recent,
      errors,
      closed: !!policy?.closed,
      remaining: res.locals.expires - Date.now(),
    });
  });
  api.get("/list/:section", async (req, res) => {
    const k = req.params.section;
    if (!Object.hasOwn(fields, k)) return refuse(res, 404, "Unknown section");
    const names = fields[k].split(" ");
    const projection = Object.fromEntries(names.map((n) => [n, 1]));
    const page = Math.min(
      100000,
      Math.max(1, parseInt(req.query.page, 10) || 1),
    );
    const q = String(req.query.q || "")
      .trim()
      .slice(0, 80);
    const filter = {};
    if (q) {
      const pattern = new RegExp(q.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&"), "i");
      filter.$or = names.map((n) => ({ [n]: pattern }));
      if (validId(q))
        for (const n of ["_id", ...names])
          filter.$or.push({
            [n]: { $in: [q, new mongoose.Types.ObjectId(q)] },
          });
      if (k === "activity" && /^\d{3}$/.test(q))
        filter.$or.push({ status: Number(q) });
    }
    const col = collection(k);
    const [total, items] = await Promise.all([
      col.countDocuments(filter),
      col
        .find(filter, { projection })
        .sort(k === "activity" ? { at: -1, _id: -1 } : { _id: -1 })
        .skip((page - 1) * 20)
        .limit(20)
        .toArray(),
    ]);
    if (k !== "activity") audit("Admin viewed " + k, "admin");
    res.json({ total, items, page, fields: names });
  });
  api.post("/change", async (req, res) => {
    const { section, id, action } = req.body || {};
    if (
      !Object.hasOwn(fields, section) ||
      !validId(id) ||
      typeof action !== "string" ||
      !/^[A-Za-z ]{1,24}$/.test(action)
    )
      return refuse(res, 400, "Invalid change");
    res.on("finish", () =>
      audit("Admin " + section + " · " + action, "admin", id, res.statusCode),
    );
    let ok;
    if (
      section === "users" &&
      ["Suspend", "Restore", "Revoke sessions"].includes(action)
    ) {
      const userId =
        site === "TaskForge" ? id : new mongoose.Types.ObjectId(id);
      const update = { $set: { updatedAt: new Date() } };
      if (action !== "Revoke sessions")
        update.$set.accountStatus =
          action === "Suspend" ? "suspended" : "active";
      if (site !== "TaskForge") update.$inc = { version: 1 };
      const result = await collection("users").updateOne(
        { _id: userId, role: { $ne: "admin" } },
        update,
      );
      ok = result.matchedCount;
      if (ok) await disconnect(id, io || app.locals.io || app.get("io"));
    } else ok = await change(section, id, action, io);
    if (!ok) return refuse(res, 409, "Change unavailable. Refresh the list.");
    res.json({ ok: true });
  });
  api.post("/registration", async (req, res) => {
    if (typeof req.body?.closed !== "boolean")
      return refuse(res, 400, "Invalid registration setting");
    const closed = req.body.closed;
    await Preferences.updateOne(
      { _id: site },
      { $set: { closed } },
      { upsert: true },
    );
    await audit(
      closed ? "Registration paused" : "Registration reopened",
      "admin",
    );
    res.json({ closed });
  });
  api.use((req, res) => refuse(res, 404, "Unknown operation"));
  api.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const code = [400, 404, 409, 413, 422].includes(err.status)
      ? err.status
      : 500;
    refuse(
      res,
      code,
      code === 500
        ? "Operation failed. Please refresh."
        : "Invalid or stale request.",
    );
  });
}
