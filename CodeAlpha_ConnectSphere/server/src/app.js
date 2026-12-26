import { control } from "./control.js";
import express from "express";
import { createServer } from "node:http";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import pino from "pino";
import { ZodError } from "zod";
import multer from "multer";
import { api } from "./routes/index.js";
import { origin } from "./config/env.js";
import { sockets } from "./sockets/index.js";
import { getStore } from "@netlify/blobs";
export const app = express(),
  server = createServer(app),
  log = pino();
app.locals.io = sockets(server);
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
app.use(
  helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }),
  cors({ origin, credentials: true }),
);
control(app, origin);
app.use((req, res, next) => {
  if (
    !["GET", "HEAD"].includes(req.method) &&
    ((req.get("Origin") && req.get("Origin") !== origin) ||
      req.get("X-Sphere") !== "1")
  )
    return res.status(403).json({ error: "Request origin or header rejected" });
  next();
});
app.get("/uploads/:file", async (req, res, next) => {
  if (
    process.env.STORAGE_DRIVER !== "netlify-blobs" ||
    process.env.CLOUDINARY_URL
  )
    return next();
  const name = req.params.file;
  if (!/^[a-f0-9-]{36}\.webp$/.test(name))
    return res.status(404).json({ error: "Route not found" });
  try {
    const data = await getStore("uploads").get(name, {
      type: "arrayBuffer",
    });
    if (!data) return res.status(404).json({ error: "Route not found" });
    res
      .set("Cache-Control", "public, max-age=31536000, immutable")
      .type("image/webp")
      .send(Buffer.from(data));
  } catch (err) {
    next(err);
  }
});
app.use("/uploads", express.static("uploads", { index: false }));
app.get("/", (req, res) => res.redirect("/api/v1/health"));
app.use("/api/v1", cookieParser(), express.json({ limit: "32kb" }), api);
app.use((req, res) => res.status(404).json({ error: "Route not found" }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  let code = err.safe || 500,
    error = err.safe ? err.message : "Server error";
  if (err instanceof ZodError || err.status === 400) {
    code = 400;
    error = "Check the submitted fields";
  } else if (err.code === 11000) {
    code = 409;
    error = "Username or email already registered";
  } else if (err instanceof multer.MulterError || err.status === 413) {
    code = 413;
    error = "Check file count and size (5 MB per image)";
  }
  if (code === 500)
    log.error({ kind: err.name, code: err.code }, "Request failed");
  res.status(code).json({ error });
});
