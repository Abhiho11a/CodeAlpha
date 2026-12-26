import mongoose from "mongoose";
const id = { type: mongoose.Schema.Types.ObjectId, required: true },
  sort = { createdAt: -1, _id: -1 };
function model(name, fields, indexes = [], unique) {
  const schema = new mongoose.Schema(fields, {
    timestamps: true,
    versionKey: false,
  });
  for (const index of indexes) schema.index({ ...index, ...sort });
  if (unique) schema.index(unique, { unique: true });
  return mongoose.model(name, schema);
}
export const User = model(
  "User",
  {
    username: { type: String, unique: true, lowercase: true, required: true },
    email: {
      type: String,
      unique: true,
      lowercase: true,
      required: true,
      select: false,
    },
    passwordHash: { type: String, required: true, select: false },
    displayName: String,
    bio: { type: String, default: "" },
    avatar: String,
    coverImage: String,
    role: { type: String, default: "user" },
    accountStatus: { type: String, default: "active" },
    version: { type: Number, default: 0 },
  },
  [{}],
);
export const Post = model(
  "Post",
  {
    authorId: id,
    content: String,
    media: String,
    visibility: { type: String, default: "public" },
    editedAt: Date,
  },
  [{}, { authorId: 1 }],
);
export const Comment = model(
  "Comment",
  {
    authorId: id,
    postId: id,
    content: String,
    visibility: { type: String, default: "public" },
  },
  [{ postId: 1 }],
);
export const Like = model("Like", { userId: id, postId: id }, [{ postId: 1 }], {
  userId: 1,
  postId: 1,
});
export const Follow = model(
  "Follow",
  { followerId: id, followingId: id },
  [{ followerId: 1 }, { followingId: 1 }],
  { followerId: 1, followingId: 1 },
);
export const Notification = model(
  "Notification",
  {
    recipientId: id,
    senderId: id,
    type: String,
    resourceType: String,
    resourceId: id,
    isRead: { type: Boolean, default: false },
  },
  [{ recipientId: 1 }, { recipientId: 1, isRead: 1 }],
);
export const fields = "username displayName bio avatar coverImage createdAt";
