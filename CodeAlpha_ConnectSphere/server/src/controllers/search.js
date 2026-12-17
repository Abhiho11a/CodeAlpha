import { z } from "zod";
import { User, fields } from "../models/index.js";
import { page } from "../utils/page.js";
import { decorate } from "./follows.js";
export function term(req) {
  return new RegExp(
    RegExp.escape(z.string().trim().min(1).max(64).parse(req.query.q)),
    "i",
  );
}
export function search(req) {
  const re = term(req);
  return page(
    User,
    { accountStatus: "active", $or: [{ username: re }, { displayName: re }] },
    req,
    (rows) => decorate(rows, req.user.id),
    fields,
  );
}
