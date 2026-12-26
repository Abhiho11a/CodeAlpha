import { User, Post, Follow, fields } from "../models/index.js";
import { profile } from "../validators/auth.js";
import { check } from "../utils/page.js";
import { save, discard } from "../services/media.js";
import { me } from "./auth.js";
export async function user(req) {
  const u = check(
    await User.findOne({
      username: req.params.username.toLowerCase(),
      accountStatus: "active",
    })
      .select(fields)
      .lean(),
    404,
    "Profile unavailable",
  );
  const [posts, followers, followingCount, edge] = await Promise.all([
    Post.countDocuments({ authorId: u._id, visibility: { $ne: "hidden" } }),
    Follow.countDocuments({ followingId: u._id }),
    Follow.countDocuments({ followerId: u._id }),
    Follow.exists({ followingId: u._id, followerId: req.user.id }),
  ]);
  return { ...u, posts, followers, followingCount, following: !!edge };
}
export async function update(req) {
  const changes = profile.parse(req.body),
    keys = Object.keys(req.files || {});
  let previous;
  try {
    for (const k of keys) changes[k] = await save(req.files[k][0]);
    previous = await User.findByIdAndUpdate(req.user.id, changes);
  } catch (e) {
    await Promise.all(keys.map((k) => discard(changes[k])));
    throw e;
  }
  await Promise.all(keys.map((k) => discard(previous[k])));
  return me({ user: await User.findById(req.user.id) });
}
