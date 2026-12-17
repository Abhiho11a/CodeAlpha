import { z } from "zod";
import mongoose from "mongoose";
import { Category, Product } from "../models/index.js";
import { id, short } from "../validators/index.js";
import { check } from "../utils/errors.js";
const text = z.string().trim().min(1).max(2000),
  money = z.int().min(1).max(1e9);
const fields = {
  name: short,
  description: text,
  isActive: z.boolean().optional(),
};
const product = z.object({
  ...fields,
  sku: short,
  categoryId: id,
  images: z
    .array(z.string().regex(/^\/images\/[\w.-]+\.(webp|png|jpg)$/))
    .min(1)
    .max(8),
  price: money,
  discountPrice: money.nullable().optional(),
  stock: z.int().min(0).max(1e6),
  specifications: text,
});
const category = z.object(fields);
export async function save(Model, input, key) {
  const schema = Model === Product ? product : category;
  const values = (key ? schema.partial() : schema).parse(input);
  if (key)
    check(
      Object.keys(values).length,
      "Supply at least one editable field",
      400,
    );
  const row = key ? await Model.findById(id.parse(key)) : new Model();
  check(row, "Record not found", 404);
  if (key && input.expectedVersion !== undefined)
    check(
      row.__v === z.int().nonnegative().parse(input.expectedVersion),
      "Record changed. Reopen the editor to see the latest values.",
    );
  row.set(values);
  row.slug = row.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  check(row.slug, "Use a name containing Latin letters or digits", 400);
  if (Model === Product) {
    check(
      !row.discountPrice || row.discountPrice < row.price,
      "Discount price must be below price",
      400,
    );
    check(
      await Category.exists({ _id: row.categoryId }),
      "Unknown category",
      400,
    );
  }
  return row.save();
}
const number = z.coerce.number().int().min(0).max(1e9);
const filters = z.object({
  q: short.optional(),
  category: id.optional(),
  min: number.optional(),
  max: number.optional(),
  page: number.min(1).max(100000).default(1),
  limit: number.min(1).max(60).default(12),
  sort: z.enum(["new", "low", "high", "name"]).default("new"),
});
export async function list(params, manage = false) {
  const { q, category, min, max, page, limit, sort } = filters.parse(params);
  const match = manage
    ? {}
    : {
        isActive: true,
        categoryId: {
          $in: await Category.find({ isActive: true }).distinct("_id"),
        },
      };
  if (category)
    match.$and = [{ categoryId: new mongoose.Types.ObjectId(category) }];
  if (q)
    match.name = { $regex: q.replace(/[^a-zA-Z0-9 ]/g, "\\$&"), $options: "i" };
  const order = {
    new: { _id: -1 },
    low: { cost: 1 },
    high: { cost: -1 },
    name: { name: 1 },
  }[sort];
  const [result] = await Product.aggregate([
    { $match: match },
    { $set: { cost: { $ifNull: ["$discountPrice", "$price"] } } },
    { $match: { cost: { $gte: min ?? 0, $lte: max ?? 1e9 } } },
    {
      $facet: {
        items: [
          { $sort: { ...order, _id: -1 } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
        ],
        count: [{ $count: "n" }],
      },
    },
  ]);
  return { items: result.items, total: result.count[0]?.n ?? 0, page, limit };
}
export async function details(key) {
  const item = await Product.findOne({ _id: id.parse(key), isActive: true });
  check(
    item && (await Category.exists({ _id: item.categoryId, isActive: true })),
    "Product not found",
    404,
  );
  return item;
}
