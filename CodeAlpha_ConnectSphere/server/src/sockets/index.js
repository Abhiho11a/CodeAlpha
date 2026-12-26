import { audit } from "../control.js";
import { Server } from "socket.io";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import { origin } from "../config/env.js";
import { identify } from "../middleware/auth.js";
export function sockets(server) {
  const io = new Server(server, {
    cors: { origin, credentials: true },
    allowRequest: (req, done) =>
      done(null, !req.headers.origin || req.headers.origin === origin),
  });
  io.engine.use(cookieParser());
  io.use(async (socket, next) => {
    try {
      const token = socket.request.cookies.sphere;
      socket.data.uid = (await identify(token)).id;
      socket.data.until = jwt.decode(token).exp * 1000;
      next();
    } catch {
      next(Error("Unauthorized"));
    }
  });
  io.on("connection", (socket) => {
    audit("Socket connected", socket.data.uid);
    socket.on("disconnect", () =>
      audit("Socket disconnected", socket.data.uid),
    );
    socket.join(socket.data.uid);
    const timeout = setTimeout(
      () => socket.disconnect(true),
      Math.max(0, socket.data.until - Date.now()),
    );
    socket.on("disconnect", () => clearTimeout(timeout));
  });
  return io;
}
