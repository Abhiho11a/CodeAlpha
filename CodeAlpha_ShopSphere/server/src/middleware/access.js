import { identify } from "../services/auth.js";
import { check } from "../utils/errors.js";
export async function member(req, res, next) {
  req.user = await identify(req.cookies.session);
  next();
}
export function admin(req, res, next) {
  check(req.user.role === "admin", "Administrator access required", 403);
  next();
}
