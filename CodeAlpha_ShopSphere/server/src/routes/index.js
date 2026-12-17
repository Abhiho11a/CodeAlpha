import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";
import { admin, member } from "../middleware/access.js";
import { respond as send, sign, logout, edit } from "../controllers/auth.js";
import { Product, Category, Order } from "../models/index.js";
import { details, list, save } from "../services/catalogue.js";
import { basket } from "../services/cart.js";
import { place, receipt, transition, dashboard } from "../services/orders.js";
import { check } from "../utils/errors.js";
const api = Router(),
  staff = [member, admin],
  limit = rateLimit({
    windowMs: 900000,
    limit: 25,
    message: { error: "Too many attempts" },
  });
api.get(
  "/health",
  send(() => {
    check(mongoose.connection.readyState === 1, "Database unavailable", 503);
    return { ready: true };
  }),
);
api.post("/auth/register", limit, sign(true));
api.post("/auth/login", limit, sign(false));
api.post("/auth/logout", member, logout);
api
  .route("/auth/me")
  .get(
    member,
    send((r) => r.user),
  )
  .patch(member, edit);
api.get(
  "/categories",
  send(() => Category.find({ isActive: true })),
);
api.get(
  "/products",
  send((r) => list(r.query)),
);
api.get(
  "/products/:id",
  send((r) => details(r.params.id)),
);
api.get(
  "/admin/categories",
  staff,
  send(() => Category.find()),
);
api.get(
  "/admin/products",
  staff,
  send((r) => list(r.query, true)),
);
for (const [path, model] of [
  ["/products", Product],
  ["/categories", Category],
]) {
  api.post(
    path,
    staff,
    send((r) => save(model, r.body), 201),
  );
  api.patch(
    path + "/:id",
    staff,
    send((r) => save(model, r.body, r.params.id)),
  );
  api.delete(
    path + "/:id",
    staff,
    send((r) => save(model, { isActive: false }, r.params.id)),
  );
}
const cart = send((r) =>
  basket(
    r.user.id,
    r.method,
    r.params.productId ?? (r.method === "POST" ? r.body?.productId : undefined),
    r.body?.quantity,
  ),
);
api.route("/cart").all(member).get(cart).delete(cart);
api.post("/cart/items", member, cart);
api.route("/cart/items/:productId").all(member).patch(cart).delete(cart);
api.post(
  "/orders",
  member,
  send((r) => place(r.user.id, r.body), 201),
);
api.get(
  "/orders/me",
  member,
  send((r) => Order.find({ userId: r.user.id }).sort({ _id: -1 })),
);
api.get(
  "/orders/:id",
  member,
  send((r) => receipt(r.params.id, r.user.role === "admin" ? null : r.user.id)),
);
api.post(
  "/orders/:id/cancel",
  member,
  send((r) => transition(r.params.id, "Cancelled", r.user.id)),
);
api.get(
  "/admin/orders",
  staff,
  send(() => Order.find().sort({ _id: -1 })),
);
api.patch(
  "/admin/orders/:id/status",
  staff,
  send((r) => transition(r.params.id, r.body?.status)),
);
api.get("/admin/dashboard", staff, send(dashboard));
export default api;
