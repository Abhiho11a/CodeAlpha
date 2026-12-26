import { Product, Category } from "./models/index.js";
import { transition } from "./services/orders.js";
export const site = "ShopSphere";
export const sections = {
  orders: "orderNumber orderStatus paymentStatus totalAmount userId createdAt",
  products: "name sku stock price isActive updatedAt",
  categories: "name isActive updatedAt",
};
export function disconnect() {
  /* Shop sessions are versioned. */
}
export async function change(section, id, action) {
  if (
    section === "orders" &&
    ["Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"].includes(
      action,
    )
  )
    return transition(id, action);
  const Model =
    section === "products"
      ? Product
      : section === "categories"
        ? Category
        : null;
  if (!Model || !["Publish", "Unpublish"].includes(action)) return false;
  const active = action === "Publish";
  return (
    await Model.updateOne(
      { _id: id, isActive: !active },
      { $set: { isActive: active }, $inc: { __v: 1 } },
    )
  ).matchedCount;
}
