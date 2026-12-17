import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { ZodError } from "zod";
import pino from "pino";
import api from "./routes/index.js";
export const log = pino({
  level: process.env.NODE_ENV === "test" ? "silent" : "info",
});
const app = express(),
  origin = process.env.ORIGIN || "http://localhost:5186";
if (process.env.TRUST_PROXY_HOPS)
  app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS));
app.use(
  helmet(),
  cors({ origin, credentials: true }),
  rateLimit({
    limit: 300,
    windowMs: 60000,
    message: { error: "Please slow down" },
  }),
);
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  res.on("finish", () =>
    log.info({ method: req.method, path: req.path, status: res.statusCode }),
  );
  if (
    !["GET", "HEAD"].includes(req.method) &&
    (req.get("X-Shop") !== "1" ||
      (req.get("origin") && req.get("origin") !== origin))
  )
    return res.status(403).json({ error: "Untrusted request" });
  next();
});
app.use("/api/v1", express.json({ limit: "32kb" }), cookieParser(), api);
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
app.use((req, res) => res.status(404).json({ error: "Not found" }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof ZodError)
    return res.status(400).json({
      error: err.issues
        .map((i) => i.path.join(".") + " " + i.message)
        .join(", "),
    });
  if (err.name === "VersionError")
    return res.status(409).json({
      error: "Record changed. Reopen the editor to see the latest values.",
    });
  if (err.code === 11000)
    return res.status(409).json({ error: "Email, name or SKU already in use" });
  const status = err.status || 500;
  if (status >= 500) log.error({ type: err.name, code: err.code });
  res.status(status).json({
    error:
      status >= 500
        ? "Service error"
        : err.type
          ? "Invalid request body"
          : err.message,
  });
});
export default app;
