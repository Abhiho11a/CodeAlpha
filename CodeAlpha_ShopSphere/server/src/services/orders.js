import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { Cart, Product, Order, User } from "../models/index.js";
import { id, phone, short } from "../validators/index.js";
import { check } from "../utils/errors.js";
import { quote } from "./cart.js";
const checkout = z.object({
  quoteId: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  idempotencyKey: z.string().uuid(),
  paymentMethod: z.literal("COD"),
  shippingAddress: z.object({
    name: short,
    phone,
    address: z.string().trim().min(5).max(300),
    city: short,
    state: short,
    postalCode: z.string().regex(/^[1-9]\d{5}$/),
  }),
});
export async function place(userId, input) {
  const values = checkout.parse(input),
    filter = { userId, idempotencyKey: values.idempotencyKey };
  try {
    return await mongoose.connection.transaction(async (session) => {
      const prior = await Order.findOne(filter).session(session);
      if (prior) return prior;
      const cart = await Cart.findOne({ userId }).session(session);
      check(cart?.items.length, "Cart is empty");
      const bill = await quote(cart, session);
      check(
        !values.quoteId || values.quoteId === bill.quoteId,
        "Cart changed. Review your updated order before confirming.",
      );
      for (const { productId, quantity, stock } of bill.items) {
        check(stock >= quantity, "Insufficient stock");
        const result = await Product.updateOne(
          { _id: productId, isActive: true, stock: { $gte: quantity } },
          { $inc: { stock: -quantity, __v: 1 } },
          { session },
        );
        check(result.modifiedCount, "Inventory changed");
      }
      const order = new Order({
        ...values,
        ...bill,
        userId,
        orderNumber: randomUUID(),
        paymentStatus: "Unpaid",
        orderStatus: "Pending",
        statusHistory: [{ status: "Pending", at: new Date() }],
      });
      await order.save({ session });
      cart.items = [];
      await cart.save({ session });
      return order;
    });
  } catch (e) {
    if (e.code === 11000) {
      const existing = await Order.findOne(filter);
      if (existing) return existing;
    }
    throw e;
  }
}
const next = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Processing", "Cancelled"],
  Processing: ["Shipped"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};
export async function receipt(key, userId, session = null) {
  const order = await Order.findOne({
    _id: id.parse(key),
    ...(userId ? { userId } : {}),
  }).session(session);
  check(order, "Order not found", 404);
  return order;
}
export function transition(key, status, userId) {
  return mongoose.connection.transaction(async (session) => {
    const order = await receipt(key, userId, session);
    check(next[order.orderStatus].includes(status), "Invalid order transition");
    if (status === "Cancelled") {
      for (const i of order.items)
        await Product.updateOne(
          { _id: i.productId },
          { $inc: { stock: i.quantity, __v: 1 } },
          { session },
        );
      order.paymentStatus = "Void";
    }
    if (status === "Delivered") order.paymentStatus = "Paid";
    order.orderStatus = status;
    order.statusHistory.push({ status, at: new Date() });
    return order.save({ session });
  });
}
export async function dashboard() {
  const [products, customers, orders, low, revenue, recent] = await Promise.all(
    [
      Product.countDocuments(),
      User.countDocuments({ role: "customer" }),
      Order.countDocuments(),
      Product.find({ isActive: true, stock: { $lte: 5 } }).select("name stock"),
      Order.aggregate([
        { $match: { orderStatus: "Delivered" } },
        { $group: { _id: null, value: { $sum: "$totalAmount" } } },
      ]),
      Order.find().sort({ _id: -1 }).limit(5),
    ],
  );
  return {
    products,
    customers,
    orders,
    low,
    revenue: revenue[0]?.value ?? 0,
    recent,
  };
}
