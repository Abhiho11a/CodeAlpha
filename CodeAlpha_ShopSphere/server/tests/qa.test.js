import { it, beforeAll, afterAll, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { appendFileSync, mkdirSync } from "node:fs";
import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import app from "../src/app.js";
import { database } from "../scripts/db.js";
import {
  User,
  Product,
  Category,
  Cart,
  Order,
  connect,
} from "../src/models/index.js";
import { seed } from "../scripts/seed.js";
const prefix = "/api/v1/",
  agent = () => request.agent(app).set("X-Shop", "1");
const staff = agent(),
  alice = agent(),
  bob = agent(),
  guest = agent(),
  adminPassword = randomUUID();
const account = () => {
  const password = randomUUID();
  return {
    email: randomUUID() + "@example.test",
    name: "Asha Mehta",
    password,
    confirmPassword: password,
  };
};
const a = account(),
  b = account();
let db, uri, user, cat, product;
const write = (data) =>
  appendFileSync(
    "qa-artifacts/logs/" + (process.env.QA_TAG || "final") + "-api.jsonl",
    JSON.stringify(data) + "\n",
  );
async function call(who, method, path, status, body) {
  const q = who[method](prefix + path);
  if (body !== undefined) q.send(body);
  const res = await q;
  write({
    actor: who === staff ? "staff" : who === guest ? "guest" : "buyer",
    method,
    path,
    status: res.status,
    expected: status,
  });
  expect(res.status, method + " " + path).toBe(status);
  if (status >= 400) {
    expect(typeof res.body.error).toBe("string");
    expect(res.body.error).not.toContain("node_modules");
  } else expect(res.body).toHaveProperty("data");
  return res.body.data;
}
const shippingAddress = {
  name: "Asha",
  phone: "9000000001",
  address: "42 Test Lane",
  city: "Pune",
  state: "MH",
  postalCode: "411001",
};
const checkout = () => ({
  idempotencyKey: randomUUID(),
  shippingAddress,
  paymentMethod: "COD",
});
beforeAll(async () => {
  mkdirSync("qa-artifacts/logs", { recursive: true });
  db = await database();
  uri = db.getUri("qa_" + randomUUID().replaceAll("-", ""));
  expect(uri).toMatch(/^mongodb:\/\/127\.0\.0\.1:\d+\/qa_/);
  await connect(uri);
  process.env.JWT_SECRET = randomUUID();
  process.env.ADMIN_EMAIL = randomUUID() + "@example.test";
  process.env.ADMIN_PASSWORD = adminPassword;
  await seed(false);
  await call(staff, "post", "auth/login", 200, {
    email: process.env.ADMIN_EMAIL,
    password: adminPassword,
  });
  user = await call(alice, "post", "auth/register", 201, a);
  await call(bob, "post", "auth/register", 201, b);
  cat = await call(staff, "post", "categories", 201, {
    name: "Audio",
    description: "Desk speakers",
  });
  product = await call(staff, "post", "products", 201, {
    name: "CafÃ© Speaker ðŸŽ§",
    description: "Compact sound",
    categoryId: cat._id,
    sku: "QA-1",
    stock: 10,
    price: 150000,
    discountPrice: 123456,
    images: ["/images/99-1.webp"],
    specifications: "Bluetooth",
  });
});
afterAll(async () => {
  await mongoose.disconnect();
  await db?.stop();
});
it("A01 health, cookies, profile and normalized single registration", async () => {
  const health = await guest.get(prefix + "health").expect(200);
  expect(health.headers["x-content-type-options"]).toBe("nosniff");
  expect(health.headers["cache-control"]).toBe("no-store");
  const u = account();
  const two = await Promise.all(
    [u, { ...u, email: " " + u.email.toUpperCase() + " " }].map((data) =>
      agent()
        .post(prefix + "auth/register")
        .send(data),
    ),
  );
  expect(two.map((r) => r.status).sort()).toEqual([201, 409]);
  expect(await User.countDocuments({ email: u.email })).toBe(1);
  const hashed = await User.findOne({ email: u.email }).select("+passwordHash");
  expect(await bcrypt.compare(u.password, hashed.passwordHash)).toBe(true);
  const cookie = two.find((r) => r.status === 201).headers["set-cookie"][0];
  expect(cookie.includes("HttpOnly") && cookie.includes("SameSite=Lax")).toBe(
    true,
  );
  expect(user).not.toHaveProperty("passwordHash");
  const edited = await call(alice, "patch", "auth/me", 200, {
    name: " Asha âœ¨ ",
    addresses: ["Demo Street"],
    phone: "9000000002",
    role: "admin",
  });
  expect(edited.role).toBe("customer");
  expect((await call(alice, "get", "auth/me", 200)).name).toBe("Asha âœ¨");
  expect((await call(bob, "get", "auth/me", 200)).name).toBe(b.name);
});
it("A02 validation, session expiry and origin boundaries", async () => {
  for (const patch of [
    { name: " " },
    { name: "x".repeat(101) },
    { email: "invalid" },
    { password: "tiny" },
    { confirmPassword: "wrong" },
    { password: "x".repeat(73) },
    { role: "admin" },
  ])
    await call(guest, "post", "auth/register", 400, { ...account(), ...patch });
  for (const body of [
    {},
    { email: 42, password: [] },
    { email: "x", password: "" },
  ])
    await call(guest, "post", "auth/login", 400, body);
  await call(guest, "post", "auth/login", 401, account());
  for (const session of [
    "invalid",
    jwt.sign({ sub: user._id, version: 0 }, process.env.JWT_SECRET, {
      expiresIn: -60,
    }),
  ])
    await request(app)
      .get(prefix + "auth/me")
      .set("Cookie", "session=" + session)
      .expect(401);
  await alice
    .post(prefix + "auth/logout")
    .set("Origin", "https://example.invalid")
    .expect(403);
  await request(app)
    .post(prefix + "orders")
    .expect(403);
  await guest
    .post(prefix + "orders")
    .set("Content-Type", "application/json")
    .send("{")
    .expect(400);
  await call(guest, "post", "orders", 413, { address: "x".repeat(34000) });
  await call(alice, "get", "auth/me", 200);
});
it("A03 route guards for the complete private surface", async () => {
  const id = product._id;
  for (const spec of [
    "post products",
    "post categories",
    "patch products/" + id,
    "delete products/" + id,
    "patch categories/" + cat._id,
    "delete categories/" + cat._id,
    "get admin/orders",
    "patch admin/orders/" + id + "/status",
    "get admin/products",
    "get admin/categories",
    "get admin/dashboard",
  ]) {
    const [m, path] = spec.split(" ");
    await call(alice, m, path, 403);
    await call(guest, m, path, 401);
  }
  for (const spec of [
    "get cart",
    "delete cart",
    "post cart/items",
    "patch cart/items/" + id,
    "delete cart/items/" + id,
    "post orders",
    "get orders/me",
    "get orders/" + id,
    "post orders/" + id + "/cancel",
    "post auth/logout",
    "get auth/me",
    "patch auth/me",
  ]) {
    const [m, path] = spec.split(" ");
    await call(guest, m, path, 401);
  }
});
it("A04 filters, types, references, visibility and atomic rejection", async () => {
  const id = product._id;
  for (const path of [
    "products/invalid",
    "products?page=0",
    "products?limit=61",
    "products?sort=unknown",
    "products?category=bad",
    "products?max=-1",
    "orders/invalid",
  ])
    await call(alice, "get", path, 400);
  await call(guest, "get", "products/" + new mongoose.Types.ObjectId(), 404);
  for (const patch of [
    { stock: -1 },
    { stock: 1.5 },
    { stock: 1000001 },
    { price: 0 },
    { price: "50" },
    { discountPrice: 150000 },
    { description: "x".repeat(2001) },
    { categoryId: String(new mongoose.Types.ObjectId()) },
    { images: ["/images/test.txt"] },
    { images: ["https://example.test/a.jpg"] },
  ])
    await call(staff, "patch", "products/" + id, 400, patch);
  expect(
    (
      await call(
        guest,
        "get",
        "products?q=" + encodeURIComponent("CafÃ©") + "&sort=high",
        200,
      )
    ).total,
  ).toBe(1);
  await call(staff, "patch", "categories/" + cat._id, 200, {
    description: "Updated",
  });
  expect((await call(guest, "get", "categories", 200))[0].description).toBe(
    "Updated",
  );
  await call(alice, "post", "cart/items", 200, { productId: id, quantity: 2 });
  await call(staff, "delete", "categories/" + cat._id, 200);
  expect((await call(guest, "get", "products", 200)).total).toBe(0);
  await call(guest, "get", "products/" + id, 404);
  await call(alice, "post", "orders", 409, checkout());
  await call(staff, "patch", "categories/" + cat._id, 200, { isActive: true });
  await call(staff, "delete", "products/" + id, 200);
  await call(alice, "post", "orders", 409, checkout());
  expect(await Order.countDocuments()).toBe(0);
  expect((await Product.findById(id)).stock).toBe(10);
  expect((await call(staff, "get", "admin/products", 200)).total).toBe(1);
  expect(await call(staff, "get", "admin/categories", 200)).toHaveLength(1);
  await call(staff, "patch", "products/" + id, 200, { isActive: true });
});
it("A05 order snapshots, rollback, ownership, refresh and indexes", async () => {
  const id = product._id;
  await call(alice, "delete", "cart", 200);
  for (const quantity of [0, 1.1, 100, "1", null])
    await call(alice, "post", "cart/items", 400, { productId: id, quantity });
  await call(alice, "post", "cart/items", 200, { productId: id, quantity: 1 });
  await call(alice, "delete", "cart/items/" + id, 200);
  await call(alice, "post", "cart/items", 200, { productId: id, quantity: 2 });
  await call(alice, "patch", "cart/items/" + id, 200, { quantity: 3 });
  expect((await call(alice, "get", "cart", 200)).subtotal).toBe(370368);
  for (const patch of [
    { paymentMethod: "card" },
    { shippingAddress: {} },
    { idempotencyKey: "bad" },
  ])
    await call(alice, "post", "orders", 400, { ...checkout(), ...patch });
  const body = { ...checkout(), totalAmount: 1 };
  const order = await call(alice, "post", "orders", 201, body);
  expect(order.totalAmount).toBe(370368);
  await call(staff, "patch", "products/" + id, 200, {
    name: "Revised",
    discountPrice: null,
  });
  expect(
    (await call(alice, "get", "orders/" + order._id, 200)).items[0].productName,
  ).toBe(product.name);
  await call(bob, "get", "orders/" + order._id, 404);
  await call(bob, "post", "orders/" + order._id + "/cancel", 404);
  await call(staff, "patch", "admin/orders/" + order._id + "/status", 200, {
    status: "Confirmed",
  });
  await call(alice, "post", "orders/" + order._id + "/cancel", 200);
  await call(alice, "post", "orders/" + order._id + "/cancel", 409);
  expect((await call(alice, "post", "orders", 201, body))._id).toBe(order._id);
  await mongoose.disconnect();
  await guest.get(prefix + "health").expect(503);
  await connect(uri);
  expect((await call(alice, "get", "orders/me", 200))[0].orderStatus).toBe(
    "Cancelled",
  );
  expect(await call(staff, "get", "admin/orders", 200)).toHaveLength(1);
  expect((await call(staff, "get", "admin/dashboard", 200)).revenue).toBe(0);
  expect((await Product.findById(id)).stock).toBe(10);
  for (const model of [User, Product, Category, Cart, Order]) {
    const keys = (await model.collection.indexes())
      .filter((i) => i.unique)
      .map((i) => Object.keys(i.key).join("+"));
    expect(keys.length).toBeGreaterThan(0);
    write({
      model: model.modelName,
      keys,
      count: await model.countDocuments(),
    });
  }
  const saved = await Order.findById(order._id);
  expect(saved.createdAt).toBeInstanceOf(Date);
  expect(saved.userId.equals(user._id)).toBeTruthy();
  expect(saved.items[0].productId.equals(id)).toBeTruthy();
  write({
    order: saved.orderStatus,
    total: saved.totalAmount,
    stock: 10,
    history: saved.statusHistory.map((h) => h.status),
  });
});
it("A06 empty product and category updates are rejected", async () => {
  await call(staff, "patch", "products/" + product._id, 400, {});
  await call(staff, "patch", "categories/" + cat._id, 400, { unknown: true });
});
it("A07 simultaneous first adds preserve both increments", async () => {
  const results = await Promise.all(
    [1, 2].map(() =>
      bob
        .post(prefix + "cart/items")
        .send({ productId: product._id, quantity: 1 }),
    ),
  );
  write({
    firstAdds: results.map((r) => r.status),
    quantity: (
      await Cart.findOne({
        userId: (await User.findOne({ email: b.email })).id,
      })
    ).items[0].quantity,
  });
  expect(results.map((r) => r.status)).toEqual([200, 200]);
  expect((await call(bob, "get", "cart", 200)).items[0].quantity).toBe(2);
});
it("A08 invalid login window ends in 429 and logout revokes existing sessions", async () => {
  const other = agent();
  await call(other, "post", "auth/login", 200, a);
  await call(alice, "post", "auth/logout", 200);
  await call(other, "get", "auth/me", 401);
  const outcomes = [];
  for (let i = 0; i < 26; i++) {
    const r = await guest.post(prefix + "auth/login").send({});
    outcomes.push(r.status);
    if (r.status === 429) break;
  }
  write({ loginStatuses: outcomes });
  expect(outcomes.at(-1)).toBe(429);
});
it("A09 stock boundaries, concurrent editor versions and terminal records", async () => {
  const id = product._id;
  const obj = await call(staff, "patch", "products/" + id, 200, {
    stock: 1000000,
  });
  const edit = (label) =>
    staff
      .patch(prefix + "products/" + id)
      .send({ description: label, expectedVersion: obj.__v });
  const updates = await Promise.all([edit("Compact"), edit("Portable")]);
  expect(updates.map((r) => r.status).sort()).toEqual([200, 409]);
  const current = await Product.findById(id);
  expect(current.__v).toBe(obj.__v + 1);
  expect(current.description).toBe(
    updates.find((r) => r.status === 200).body.data.description,
  );
  await call(bob, "patch", "cart/items/" + id, 200, { quantity: 99 });
  await call(bob, "post", "cart/items", 409, { productId: id, quantity: 1 });
  const bill = await call(bob, "get", "cart", 200);
  expect(bill.items[0].quantity).toBe(99);
  await call(bob, "patch", "cart/items/" + id, 200, { quantity: 1 });
  await call(bob, "post", "orders", 409, {
    ...checkout(),
    quoteId: bill.quoteId,
  });
  expect((await Product.findById(id)).stock).toBe(1000000);
  expect(await Order.countDocuments()).toBe(1);
  await call(
    staff,
    "patch",
    "admin/orders/" + (await Order.findOne()).id + "/status",
    409,
    { status: "Processing" },
  );
  await call(staff, "patch", "products/" + new mongoose.Types.ObjectId(), 404, {
    name: "Missing",
  });
  await call(staff, "post", "categories", 409, {
    name: "Audio",
    description: "Repeat",
  });
  await call(staff, "post", "products", 400, {});
  await call(staff, "post", "categories", 400, { name: "" });
  await call(bob, "patch", "auth/me", 400, {
    name: "",
    addresses: [],
    phone: "",
  });
  write({
    editorStatuses: updates.map((r) => r.status),
    cartLimit: 99,
    staleQuote: "rejected",
  });
});
