import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { auth } from "../middleware/auth.js";
import { upload } from "../services/media.js";
import { oid } from "../utils/page.js";
import { register, login, logout, me } from "../controllers/auth.js";
import { user, update } from "../controllers/users.js";
import { follow, people, suggestions } from "../controllers/follows.js";
import { search } from "../controllers/search.js";
import { create, post } from "../controllers/posts.js";
import { comments, comment } from "../controllers/comments.js";
import { like } from "../controllers/likes.js";
import { feed } from "../controllers/feed.js";
import { notifications, read } from "../controllers/notifications.js";
export const api = Router();
for (const key of ["userId", "postId", "commentId", "notificationId"])
  api.param(key, (req, res, next, value) => {
    req.params[key] = oid.parse(value);
    next();
  });
const run = (fn) => async (req, res) => res.json(await fn(req, res));
const limit = (max, opts = {}) =>
  rateLimit({
    windowMs: 60000,
    limit: max,
    message: { error: "Too many requests. Try again in a minute." },
    ...opts,
  });
const signin = limit(12),
  writes = limit(60, {
    keyGenerator: (r) => r.user.id,
    skip: (r) => r.method === "GET",
  });
api.get(
  "/health",
  run(() => ({ ok: true })),
);
api.post("/auth/register", signin, run(register));
api.post("/auth/login", signin, run(login));
api.use(auth, writes);
api.get("/auth/me", run(me));
api.post("/auth/logout", run(logout));
api.patch(
  "/users/me",
  upload.fields([
    { name: "avatar", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
  ]),
  run(update),
);
api.get("/users/search", run(search));
api.get("/users/suggestions", run(suggestions));
api.get("/users/:userId/posts", run(feed));
api.get(["/users/:userId/followers", "/users/:userId/following"], run(people));
api.route("/users/:userId/follow").put(run(follow)).delete(run(follow));
api.get("/users/:username", run(user));
api.post("/posts", upload.single("media"), run(create));
api.route("/posts/:postId").get(run(post)).patch(run(post)).delete(run(post));
api.route("/posts/:postId/comments").get(run(comments)).post(run(comments));
api.route("/comments/:commentId").patch(run(comment)).delete(run(comment));
api.route("/posts/:postId/like").put(run(like)).delete(run(like));
api.get("/posts/:postId/likes", run(like));
api.get(["/feed/home", "/feed/explore"], run(feed));
api.get("/notifications", run(notifications));
api.patch(
  ["/notifications/read-all", "/notifications/:notificationId/read"],
  run(read),
);
