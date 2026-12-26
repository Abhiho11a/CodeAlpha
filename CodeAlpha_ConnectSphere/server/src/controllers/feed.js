import { Post } from "../models/index.js";
import { page } from "../utils/page.js";
import { following } from "./follows.js";
import { enrich } from "../services/posts.js";
import { term } from "./search.js";
export async function feed(req) {
  const filter = req.params.userId
    ? { authorId: req.params.userId }
    : req.path.endsWith("/home")
      ? { authorId: { $in: [req.user._id, ...(await following(req.user.id))] } }
      : req.query.q !== undefined
        ? { content: term(req) }
        : { authorId: { $ne: req.user._id } };
  return page(
    Post,
    { ...filter, visibility: { $ne: "hidden" } },
    req,
    enrich(req),
  );
}
