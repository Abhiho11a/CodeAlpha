import { createHash } from "node:crypto";
import mongoose from "mongoose";
import { z } from "zod";
import { Cart, Category, Product } from "../models/index.js";
import { id } from "../validators/index.js";
import { check } from "../utils/errors.js";
export async function quote(cart, session = null) {
  const products = await Product.find({
    _id: { $in: cart.items.map((i) => i.productId) },
    isActive: true,
  }).session(session);
  const categories = await Category.find({ isActive: true })
    .session(session)
    .distinct("_id");
  const items = cart.items.map(({ productId, quantity }) => {
    const p = products.find((row) => row._id.equals(productId));
    const stock =
      p && categories.some((c) => c.equals(p.categoryId)) ? p.stock : 0;
    return {
      productId,
      quantity,
      stock,
      productName: p?.name ?? "Unavailable product",
      image: p?.images[0],
      unitPrice: p?.discountPrice ?? p?.price ?? 0,
    };
  });
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  // Bind the shopper's review to the exact items and current server prices.
  const quoteId = createHash("sha256")
    .update(
      JSON.stringify(
        items.map(({ productId, quantity, unitPrice, productName }) => [
          productId,
          quantity,
          unitPrice,
          productName,
        ]),
      ),
    )
    .digest("hex");
  return { quoteId, items, subtotal, deliveryFee: 0, totalAmount: subtotal };
}
export async function basket(userId, method, key, qty) {
  if (method === "GET")
    return quote((await Cart.findOne({ userId })) ?? { items: [] });
  if (key !== undefined) id.parse(key);
  const mutate = () =>
    mongoose.connection.transaction(async (session) => {
      const cart =
        (await Cart.findOne({ userId }).session(session)) ??
        new Cart({ userId });
      const item = cart.items.find((i) => i.productId.equals(key));
      if (method === "DELETE")
        cart.items = key
          ? cart.items.filter((i) => !i.productId.equals(key))
          : [];
      else {
        id.parse(key);
        const quantity =
          z.int().min(1).max(99).parse(qty) +
          (method === "POST" ? (item?.quantity ?? 0) : 0);
        check(method === "POST" || item, "Item not found", 404);
        check(quantity <= 99, "Maximum 99 per product");
        if (item) item.quantity = quantity;
        else cart.items.push({ productId: key, quantity });
        check(cart.items.length <= 100, "Cart limit reached");
      }
      const data = await quote(cart, session);
      if (method !== "DELETE")
        check(
          data.items.some(
            (i) => i.productId.equals(key) && i.quantity <= i.stock,
          ),
          "Insufficient stock",
        );
      await cart.save({ session });
      return data;
    });
  // Concurrent first inserts can race on the unique user index.
  try {
    return await mutate();
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.userId && method === "POST")
      return mutate();
    throw error;
  }
}
