import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/index.js";
import { check } from "../utils/errors.js";
export async function authenticate(input, signup) {
  let user;
  if (signup) {
    user = await User.create({
      email: input.email,
      name: input.name,
      passwordHash: await bcrypt.hash(input.password, 12),
    });
  } else {
    user = await User.findOne({
      email: input.email,
      accountStatus: { $ne: "suspended" },
    }).select("+passwordHash");
    check(
      user && (await bcrypt.compare(input.password, user.passwordHash)),
      "Invalid email or password",
      401,
    );
  }
  return {
    token: jwt.sign(
      { sub: String(user.id), version: user.version },
      process.env.JWT_SECRET,
      { expiresIn: "8h" },
    ),
    user: await User.findById(user.id),
  };
}
export async function identify(token) {
  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    check(false, "Please sign in", 401);
  }
  const user = await User.findOne({
    _id: claims.sub,
    accountStatus: { $ne: "suspended" },
  });
  check(user && user.version === claims.version, "Session expired", 401);
  return user;
}
