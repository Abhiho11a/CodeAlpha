import { Like } from "../models/index.js";
import { attach, page } from "../utils/page.js";
import { getPost } from "../services/posts.js";
import { notify } from "./notifications.js";
import { decorate } from "./follows.js";
export async function like(req) {
  const p = await getPost(req),
    edge = { postId: p._id, userId: req.user.id };
  if (req.method === "GET")
    return page(Like, { postId: p._id }, req, async (rows) =>
      decorate(
        (await attach(rows, "userId")).map((x) => x.author),
        req.user.id,
      ),
    );
  if (req.method === "PUT") {
    if (
      (await Like.updateOne(edge, { $setOnInsert: edge }, { upsert: true }))
        .upsertedCount
    )
      await notify(req, p.authorId, "like", p._id);
  } else await Like.deleteOne(edge);
  return {
    liked: req.method === "PUT",
    likes: await Like.countDocuments({ postId: p._id }),
  };
}
