import { Follow, User, fields } from "../models/index.js";
import { page, check, attach } from "../utils/page.js";
import { notify } from "./notifications.js";
export const following = (id) =>
  Follow.distinct("followingId", { followerId: id });
export async function decorate(users, id) {
  const ids = new Set(
    (
      await Follow.distinct("followingId", {
        followerId: id,
        followingId: { $in: users.map((x) => x._id) },
      })
    ).map(String),
  );
  return users.map((x) => ({ ...x, following: ids.has(String(x._id)) }));
}
export async function suggestions(req) {
  return page(
    User,
    {
      _id: { $nin: [req.user._id, ...(await following(req.user.id))] },
      accountStatus: "active",
    },
    req,
    undefined,
    fields,
  );
}
export async function follow(req) {
  const followerId = req.user.id,
    followingId = req.params.userId;
  check(followerId !== followingId, 400, "Cannot follow yourself");
  check(
    await User.exists({ _id: followingId, accountStatus: "active" }),
    404,
    "User unavailable",
  );
  const edge = { followerId, followingId };
  if (req.method === "PUT") {
    if (
      (await Follow.updateOne(edge, { $setOnInsert: edge }, { upsert: true }))
        .upsertedCount
    )
      await notify(req, followingId, "follow", followerId);
  } else await Follow.deleteOne(edge);
  return { following: req.method === "PUT" };
}
export function people(req) {
  const incoming = req.path.endsWith("/followers");
  return page(
    Follow,
    { [incoming ? "followingId" : "followerId"]: req.params.userId },
    req,
    async (rows) =>
      decorate(
        (await attach(rows, incoming ? "followerId" : "followingId")).map(
          (x) => x.author,
        ),
        req.user.id,
      ),
  );
}
