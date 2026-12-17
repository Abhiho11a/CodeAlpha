import { beforeAll, afterAll, it, expect } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import app from "../src/app.js";
import { database } from "../scripts/db.js";
import { User, Product, Order } from "../src/models/index.js";
import { connect } from "../src/models/index.js";
let db, category;
const agent = () => request.agent(app).set("X-Shop", "1"),
  a = agent(),
  b = agent(),
  admin = agent(),
  base = "/api/v1/";
const password = randomUUID();
const credentials = (email) => ({
  email,
  password,
  name: "Test",
  confirmPassword: password,
});
const address = {
  name: "Test",
  phone: "9876543210",
  address: "Test street",
  city: "Pune",
  state: "Maharashtra",
  postalCode: "411001",
};
const checkout = () => ({
  shippingAddress: address,
  paymentMethod: "COD",
  idempotencyKey: randomUUID(),
  totalAmount: 1,
});
const cart = base + "cart/items",
  orders = base + "orders",
  products = base + "products";
function create(stock = 3) {
  const sku = randomUUID();
  return admin
    .post(products)
    .send({
      name: "Speaker " + sku,
      categoryId: category,
      sku,
      images: ["/images/99-1.webp"],
      price: 15000,
      discountPrice: 12000,
      stock,
      description: "Portable audio",
      specifications: "Wireless",
    })
    .expect(201)
    .then((r) => r.body.data._id);
}
const add = (client, productId, quantity = 1) =>
  client.post(cart).send({ productId, quantity, price: 1 });
beforeAll(async () => {
  delete process.env.ADMIN_EMAIL
delete process.env.ADMIN_PASSWORD
process.env.JWT_SECRET = randomUUID();
  db = await database();
  await connect(db.getUri("isolated"));
  for (const [client, email] of [
    [a, "a@example.org"],
    [b, "b@example.org"],
    [admin, "admin@example.org"],
  ]) {
    const r = await client
      .post(base + "auth/register")
      .send(credentials(email))
      .expect(201);
    expect(r.body.data.passwordHash).toBeUndefined();
  }
  await User.updateOne({ email: "admin@example.org" }, { role: "admin" });
  category = (
    await admin
      .post(base + "categories")
      .send({ name: "Audio", description: "Music" })
      .expect(201)
  ).body.data._id;
}, 180000);
afterAll(async () => {
  await mongoose.disconnect();
  await db?.stop();
}, 30000);
it("normalizes accounts, rejects duplicates, invalid credentials and role injection", async () => {
  await a
    .post(base + "auth/register")
    .send(credentials(" A@example.org "))
    .expect(409);
  await a
    .post(base + "auth/register")
    .send({ ...credentials("c@example.org"), role: "admin" })
    .expect(400);
  await agent()
    .post(base + "auth/login")
    .send({ email: "a@example.org", password: randomUUID() })
    .expect(401);
  await agent()
    .get(base + "cart")
    .expect(401);
  await b.get(base + "admin/dashboard").expect(403);
  await b.post(products).send({}).expect(403);
  await request(app)
    .post(base + "auth/login")
    .send({})
    .expect(403);
});
it("creates, edits, filters, paginates and deactivates products", async () => {
  const id = await create();
  await create();
  await admin
    .patch(products + "/" + id)
    .send({ price: 16000 })
    .expect(200);
  expect((await a.get(products + "/" + id)).body.data.price).toBe(16000);
  const r = await a
    .get(products + "?q=speaker&limit=1&page=2&max=12000&category=" + category)
    .expect(200);
  expect(r.body.data.items).toHaveLength(1);
  expect(r.body.data.total).toBe(2);
  await admin.delete(products + "/" + id).expect(200);
  await a.get(products + "/" + id).expect(404);
});
it("rejects invalid stock, persists cart across login and recalculates totals", async () => {
  const id = await create();
  await add(a, id, -1).expect(400);
  await add(a, id, 4).expect(409);
  await add(a, await create(0)).expect(409);
  await add(a, id).expect(200);
  await a
    .patch(cart + "/" + id)
    .send({ quantity: 2 })
    .expect(200);
  await a.post(base + "auth/logout").expect(200);
  await a.get(base + "cart").expect(401);
  await a
    .post(base + "auth/login")
    .send({ email: "a@example.org", password })
    .expect(200);
  expect((await a.get(base + "cart")).body.data.subtotal).toBe(24000);
  await admin
    .patch(products + "/" + id)
    .send({ discountPrice: 11000 })
    .expect(200);
  const body = checkout();
  const [first, retry] = await Promise.all(
    [1, 2].map(() => a.post(orders).send(body).expect(201)),
  );
  const o = first.body.data;
  expect(o.totalAmount).toBe(22000);
  expect(retry.body.data._id).toBe(o._id);
  expect((await Product.findById(id)).stock).toBe(1);
  expect((await a.get(base + "cart")).body.data.items).toHaveLength(0);
  await b.get(orders + "/" + o._id).expect(404);
  await b.post(orders + "/" + o._id + "/cancel").expect(404);
  await admin
    .patch(base + "admin/orders/" + o._id + "/status")
    .send({ status: "Delivered" })
    .expect(409);
  const cancel = () => a.post(orders + "/" + o._id + "/cancel");
  expect(
    (await Promise.all([cancel(), cancel()])).map((r) => r.status).sort(),
  ).toEqual([200, 409]);
  expect((await Product.findById(id)).stock).toBe(3);
  expect((await a.get(orders + "/me")).body.data[0].orderStatus).toBe(
    "Cancelled",
  );
});
it("sells the final unit once and counts only delivered revenue", async () => {
  const id = await create(1);
  for (const client of [a, b]) await add(client, id).expect(200);
  const results = await Promise.all(
    [a, b].map((c) => c.post(orders).send(checkout())),
  );
  expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  expect((await Product.findById(id)).stock).toBe(0);
  expect(await Order.countDocuments({ "items.productId": id })).toBe(1);
  const o = results.find((r) => r.status === 201).body.data;
  for (const status of ["Confirmed", "Processing", "Shipped", "Delivered"])
    await admin
      .patch(base + "admin/orders/" + o._id + "/status")
      .send({ status })
      .expect(200);
  expect((await admin.get(base + "admin/dashboard")).body.data.revenue).toBe(
    12000,
  );
});
it("seeds a repeatable catalogue with optional discounts and local media", async () => {
  const { seed } = await import("../scripts/seed.js");
  const { existsSync } = await import("node:fs");
  await seed();
  await seed();
  const rows = await Product.find({ sku: /^DEMO-/ });
  expect(rows).toHaveLength(35);
  expect(
    rows.every((p) =>
      p.images.every((path) => existsSync("client/public" + path)),
    ),
  ).toBe(true);
});
