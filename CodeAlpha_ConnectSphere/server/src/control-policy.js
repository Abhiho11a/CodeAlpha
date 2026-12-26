import { Post, Comment } from "./models/index.js";
export const site = "ConnectSphere";
export const sections = {
  posts: "content authorId visibility createdAt",
  comments: "content authorId postId visibility createdAt",
  follows: "followerId followingId createdAt",
  likes: "postId userId createdAt",
};
export function disconnect(id, io) {
  io?.in(id).disconnectSockets(true);
}
export async function change(section, id, action) {
  const Model =
    section === "posts" ? Post : section === "comments" ? Comment : null;
  if (!Model || !["Hide", "Show"].includes(action)) return false;
  const hide = action === "Hide";
  return (
    await Model.updateOne(
      { _id: id, visibility: hide ? { $in: ["public", null] } : "hidden" },
      { $set: { visibility: hide ? "hidden" : "public" } },
    )
  ).matchedCount;
}
