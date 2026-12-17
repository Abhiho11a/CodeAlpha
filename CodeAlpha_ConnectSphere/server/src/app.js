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
export const app = express(),
  server = createServer(app),
  log = pino();
app.locals.io = sockets(server);
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        imgSrc: ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
      },
    },
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
  cors({ origin, credentials: true }),
);
app.use((req, res, next) => {
  if (
    !["GET", "HEAD"].includes(req.method) &&
    ((req.get("Origin") && req.get("Origin") !== origin) ||
      req.get("X-Sphere") !== "1")
  )
    return res.status(403).json({ error: "Request origin or header rejected" });
  next();
});
app.use("/uploads", express.static("uploads", { index: false }));
app.use("/api/v1", cookieParser(), express.json({ limit: "32kb" }), api);
if (process.env.NODE_ENV === "production") {
  app.use(express.static("client/dist"));
  app.get(
    /^(?!\/(?:api|uploads|assets|socket\.io)(?:\/|$)).*/,
    (req, res, next) => {
      if (!req.accepts("html")) return next();
      res.sendFile("client/dist/index.html", { root: process.cwd() });
    },
  );
}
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
