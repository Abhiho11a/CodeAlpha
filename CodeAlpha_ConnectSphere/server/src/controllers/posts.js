import { z } from "zod";
import { Post, Comment, Like, Notification } from "../models/index.js";
import { save, discard } from "../services/media.js";
import { owner, getPost, enrich } from "../services/posts.js";
import { check } from "../utils/page.js";
const body = z
  .object({ content: z.string().trim().max(2000).default("") })
  .strict();
export async function create(req) {
  const { content } = body.parse(req.body || {});
  check(content || req.file, 400, "Write something or add an image");
  const media = await save(req.file);
  try {
    return await Post.create({ authorId: req.user.id, content, media });
  } catch (e) {
    await discard(media);
    throw e;
  }
}
export async function post(req) {
  const p = await getPost(req);
  if (req.method === "GET") return (await enrich(req)([p]))[0];
  owner(req, p);
  if (req.method === "PATCH") {
    const { content } = body.required().parse(req.body);
    check(content || p.media);
    return Post.findByIdAndUpdate(
      p._id,
      { content, editedAt: new Date() },
      { returnDocument: "after" },
    );
  }
  await Post.deleteOne({ _id: p._id });
  await Promise.all([
    Comment.deleteMany({ postId: p._id }),
    Like.deleteMany({ postId: p._id }),
    Notification.deleteMany({ resourceId: p._id }),
    discard(p.media),
  ]);
  return { ok: true };
}
