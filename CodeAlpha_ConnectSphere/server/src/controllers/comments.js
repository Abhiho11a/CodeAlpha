import { Comment } from "../models/index.js";
import { z } from "zod";
import { attach, page, check } from "../utils/page.js";
import { getPost, owner } from "../services/posts.js";
import { notify } from "./notifications.js";
const body = z.object({ content: z.string().trim().min(1).max(500) }).strict();
export async function comments(req) {
  const p = await getPost(req);
  if (req.method === "GET")
    return page(
      Comment,
      { postId: p._id, visibility: { $ne: "hidden" } },
      req,
      (rows) => attach(rows),
    );
  const c = await Comment.create({
    ...body.parse(req.body),
    postId: p._id,
    authorId: req.user.id,
  });
  await notify(req, p.authorId, "comment", p._id);
  return c;
}
export async function comment(req) {
  const c = check(
    await Comment.findById(req.params.commentId),
    404,
    "Comment unavailable",
  );
  owner(req, c);
  if (req.method === "PATCH") {
    c.content = body.parse(req.body).content;
    return c.save();
  }
  await c.deleteOne();
  return { ok: true };
}
