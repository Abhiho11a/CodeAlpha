import jwt from "jsonwebtoken";
import { secret, prod } from "../config/env.js";
import { User } from "../models/index.js";
import { check } from "../utils/page.js";
export const cookie = {
  httpOnly: true,
  secure: prod,
  sameSite: process.env.CROSS_SITE === "true" ? "none" : "lax",
  path: "/",
};
export function issue(res, user) {
  res.locals.actor = user.id;
  res.cookie(
    "sphere",
    jwt.sign({ sub: String(user._id), v: user.version }, secret, {
      expiresIn: "8h",
    }),
    { ...cookie, maxAge: 28800000 },
  );
}
export async function identify(token) {
  let data;
  try {
    data = jwt.verify(token, secret, { algorithms: ["HS256"] });
  } catch {
    check(false, 401, "Sign in required");
  }
  return check(
    await User.findOne({
      _id: data.sub,
      version: data.v,
      accountStatus: "active",
    }),
    401,
    "Session expired",
  );
}
export async function auth(req, res, next) {
  req.user = await identify(req.cookies.sphere);
  next();
}
