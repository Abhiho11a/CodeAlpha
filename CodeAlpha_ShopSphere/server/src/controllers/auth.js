import { authenticate } from "../services/auth.js";
import { register, login, profile } from "../validators/index.js";
export const respond =
  (fn, status = 200) =>
  async (req, res) => {
    const data = await fn(req, res);
    res.status(status).json({ data });
  };
const options = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};
export const sign = (signup) =>
  respond(
    async (req, res) => {
      const { user, token } = await authenticate(
        (signup ? register : login).parse(req.body),
        signup,
      );
      res.locals.actor = user.id;
      res.cookie("session", token, { ...options, maxAge: 28800000 });
      return user;
    },
    signup ? 201 : 200,
  );
export const logout = respond(async ({ user }, res) => {
  await user.updateOne({ $inc: { version: 1 } });
  res.clearCookie("session", options);
  return true;
});
export const edit = respond(({ user, body }) =>
  user.set(profile.parse(body)).save(),
);
