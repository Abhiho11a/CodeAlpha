import { Like, Comment, Post } from "../models/index.js";
import { attach, check } from "../utils/page.js";
export async function getPost(req) {
  return check(
    await Post.findOne({
      _id: req.params.postId,
      visibility: { $ne: "hidden" },
    }).lean(),
    404,
    "Post unavailable",
  );
}
export function owner(req, item) {
  check(
    String(item.authorId) === req.user.id,
    403,
    "Only the author can change this",
  );
}
export const enrich = (req) => async (rows) => {
  const postId = { $in: rows.map((x) => x._id) };
  async function counts(Model) {
    return new Map(
      (
        await Model.aggregate([
          { $match: { postId, visibility: { $ne: "hidden" } } },
          { $group: { _id: "$postId", n: { $sum: 1 } } },
        ])
      ).map((x) => [String(x._id), x.n]),
    );
  }
  const [posts, likes, comments, mine] = await Promise.all([
    attach(rows),
    counts(Like),
    counts(Comment),
    Like.distinct("postId", { postId, userId: req.user.id }),
  ]);
  return posts.map((x) => ({
    ...x,
    likes: likes.get(String(x._id)) || 0,
    comments: comments.get(String(x._id)) || 0,
    liked: mine.some((id) => id.equals(x._id)),
  }));
};
