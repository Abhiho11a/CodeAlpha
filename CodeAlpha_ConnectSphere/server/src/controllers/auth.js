import bcrypt from "bcryptjs";
import { User } from "../models/index.js";
import { credentials, registration } from "../validators/auth.js";
import { issue, cookie } from "../middleware/auth.js";
import { check } from "../utils/page.js";
export const me = ({ user }) => ({
  username: user.username,
  displayName: user.displayName,
  _id: user.id,
  avatar: user.avatar,
  bio: user.bio,
  coverImage: user.coverImage,
});
export async function register(req, res) {
  const { password, ...input } = registration.parse(req.body);
  const user = await User.create({
    ...input,
    passwordHash: await bcrypt.hash(password, 12),
  });
  issue(res, user);
  return me({ user });
}
export async function login(req, res) {
  const { email, password } = credentials.parse(req.body);
  const user = await User.findOne({ email, accountStatus: "active" }).select(
    "+passwordHash",
  );
  check(
    user && (await bcrypt.compare(password, user.passwordHash)),
    401,
    "Incorrect email or password",
  );
  issue(res, user);
  return me({ user });
}
export async function logout(req, res) {
  await User.updateOne({ _id: req.user.id }, { $inc: { version: 1 } });
  req.app.locals.io.in(req.user.id).disconnectSockets();
  res.clearCookie("sphere", cookie);
  return { ok: true };
}
