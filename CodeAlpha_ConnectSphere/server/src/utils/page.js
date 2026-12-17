import { z } from "zod";
export function check(ok, status = 400, message = "Invalid request") {
  if (!ok) throw Object.assign(Error(message), { safe: status });
  return ok;
}
export const oid = z
  .string()
  .regex(/^[a-f0-9]{24}$/i)
  .transform((x) => x.toLowerCase());
export async function page(
  Model,
  filter,
  { query },
  map = (x) => x,
  select = "",
) {
  const limit = z.coerce
    .number()
    .int()
    .min(1)
    .max(30)
    .default(10)
    .parse(query.limit);
  if (query.cursor) {
    const [date, id] = z.string().max(64).parse(query.cursor).split("_");
    const time = new Date(z.iso.datetime().parse(date));
    filter = {
      $and: [
        filter,
        {
          $or: [
            { createdAt: { $lt: time } },
            { createdAt: time, _id: { $lt: oid.parse(id) } },
          ],
        },
      ],
    };
  }
  const rows = await Model.find(filter)
    .select(select)
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit + 1)
    .lean();
  const more = rows.length > limit;
  if (more) rows.pop();
  const last = rows.at(-1);
  return {
    items: await map(rows),
    next: more ? last.createdAt.toISOString() + "_" + last._id : null,
  };
}
export async function attach(rows, key = "authorId") {
  const { User, fields } = await import("../models/index.js");
  const users = await User.find({ _id: { $in: rows.map((x) => x[key]) } })
    .select(fields)
    .lean();
  const byId = new Map(users.map((x) => [String(x._id), x]));
  return rows.map((x) => ({ ...x, author: byId.get(String(x[key])) }));
}
