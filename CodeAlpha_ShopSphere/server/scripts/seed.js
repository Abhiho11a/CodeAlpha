import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import products from "./products.json" with { type: "json" };
import { User, Product, Category, connect } from "../src/models/index.js";
import { login } from "../src/validators/index.js";
import { save } from "../src/services/catalogue.js";
export async function seed(demo = true) {
  if (process.env.ADMIN_EMAIL || process.env.ADMIN_PASSWORD) {
    const { email, password } = login.parse({
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
    const existing = await User.findOne({ email });
    if (existing && existing.role !== "admin")
      throw Error("Admin email already belongs to a customer");
    if (!existing)
      await User.create({
        email,
        name: "Store manager",
        role: "admin",
        passwordHash: await bcrypt.hash(password, 12),
      });
  }
  if (!demo) return;
  const ids = [
      6, 7, 8, 9, 10, 12, 13, 14, 45, 46, 78, 80, 81, 82, 159, 93, 94, 106, 193,
      194, 88, 89, 91, 92, 90, 99, 100, 103, 107, 101, 175, 155, 172, 154, 176,
    ],
    prices = [
      3999, 11999, 8999, 7299, 9999, 45999, 6499, 13999, 799, 999, 154900,
      99999, 84999, 109900, 45900, 2499, 149999, 26999, 3999, 3499, 14995, 8995,
      3999, 4999, 7999, 9999, 12900, 10900, 5999, 59900, 3499, 1499, 2299, 1999,
      2799,
    ];
  const categories = [
    "Fragrance",
    "Home",
    "Computing",
    "Watches",
    "Sneakers",
    "Audio",
    "Accessories",
  ];
  const rank = [90, 106, 101, 175, 78, 8, 12, 155];
  for (const n of [
    ...ids.filter((n) => !rank.includes(n)),
    ...rank.reverse(),
  ]) {
    const i = ids.indexOf(n),
      name = categories[Math.floor(i / 5)],
      sku = "DEMO-" + n,
      p = products.find((p) => p.id === n);
    const cat =
      (await Category.findOne({ name })) ??
      (await save(Category, { name, description: name + " collection" }));
    if (!(await Product.exists({ sku })))
      await save(Product, {
        sku,
        name: n === 92 ? "Sports Sneakers Off White Red II" : p.title,
        categoryId: cat.id,
        price: prices[i] * 100,
        discountPrice: i % 3 === 1 ? Math.round(prices[i] * 0.8) * 100 : null,
        description: p.description,
        specifications: [p.brand, name, p.category.replaceAll("-", " "), sku]
          .filter(Boolean)
          .join(" Â· "),
        stock: i === 3 ? 0 : (i % 8) + 3,
        images: p.images.map(
          (_, j) => "/images/" + n + "-" + (j + 1) + ".webp",
        ),
      });
  }
}
if (import.meta.main) {
  const adminOnly = process.argv.includes("--admin-only");
  const target = process.env.MONGODB_URI;
  if (!target)
    throw Error("Provide an explicit database URI for standalone seeding");
  if (
    !adminOnly &&
    (process.env.NODE_ENV === "production" ||
      !/\/([a-z0-9_-]*_)?(demo|dev|test)(\?|$)/i.test(target))
  )
    throw Error(
      "Demo seed requires a development database ending in _demo, _dev or _test",
    );
  if (adminOnly && !(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD))
    throw Error("Provide both administrator settings");
  await connect(target);
  try {
    await seed(!process.argv.includes("--admin-only"));
  } finally {
    await mongoose.disconnect();
  }
}
