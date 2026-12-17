import {
  test,
  expect,
  role,
  button,
  link,
  fill,
  login,
  identity,
  record,
  shipping,
  shot,
} from "./fixture.js";
import { Cart, Order, Product, User } from "../../server/src/models/index.js";
test("E01 customer journey and private COD receipt", async ({
  page: p,
  store: { url },
  browserName,
}) => {
  const u = identity();
  await p.goto(url);
  await expect(p.locator("article")).toHaveCount(8);
  await p.evaluate(() =>
    Promise.all([...document.images].map((i) => i.decode())),
  );
  await shot(p, browserName + "-home");
  record({
    browserName,
    perf: await p.evaluate(() => ({
      load: performance.getEntriesByType("navigation")[0].loadEventEnd,
      paint: performance
        .getEntriesByType("paint")
        .map((e) => [e.name, e.startTime]),
      images: performance
        .getEntriesByType("resource")
        .filter((e) => e.initiatorType === "img")
        .reduce((n, e) => n + e.transferSize, 0),
      requests: performance.getEntriesByType("resource").length,
    })),
  });
  await button(p, "Next");
  await button(p, "Previous");
  await link(p, "Shop collection");
  await button(p, "Next");
  await expect(p).toHaveURL(/page=2/);
  await button(p, "Previous");
  await link(p, "Sneakers");
  await expect(p.locator("article")).toHaveCount(5);
  await fill(p, {
    "min price in rupees": "5000",
    "max price in rupees": "10000",
  });
  await button(p, "Apply");
  await p.getByLabel("Sort").selectOption("low");
  await expect(p.locator("article").first()).toContainText("Puma");
  await link(p, "Reset");
  await p.getByLabel("Search products").fill("Puma");
  await p.getByLabel("Search products").press("Enter");
  await expect(p.locator("article")).toHaveCount(1);
  await p.locator("article a").click();
  await button(p, "View 2");
  await expect(p.locator(".picture img").first()).toHaveAttribute(
    "src",
    "/images/90-2.webp",
  );
  await button(p, "Add to cart");
  await expect(role(p, "heading", "Sign in")).toBeVisible();
  await login(p, url, u, true);
  const user = await User.findOne({ email: u.email }).select("+passwordHash");
  expect(user.passwordHash.startsWith("$2")).toBeTruthy();
  await link(p, "Account");
  await fill(p, {
    Name: "Mira Sen",
    Phone: "9000000001",
    "Default address": "18 Demo Lane",
  });
  await button(p, "Save changes");
  await expect(p.getByRole("status")).toHaveText("Saved");
  await p.reload();
  await expect(p.getByLabel("Name", { exact: true })).toHaveValue("Mira Sen");
  await link(p, "ShopSphere");
  const product = await Product.findOne({ sku: "DEMO-90" }),
    add = "Add Puma Future Rider Trainers to cart";
  await button(p, add);
  await expect(role(p, "link", "Cart").locator("b")).toHaveText("1");
  await button(p, add);
  await expect(role(p, "link", "Cart").locator("b")).toHaveText("2");
  await button(p, "Add Apple Watch Series 4 Gold to cart");
  await link(p, "Cart");
  await expect(p.locator(".line")).toHaveCount(2);
  await p
    .locator(".line")
    .filter({ hasText: "Watch" })
    .getByText("Remove")
    .click();
  await expect(p.locator(".line")).toHaveCount(1);
  await button(p, "Increase");
  await expect(role(p, "button", "Increase")).toBeDisabled();
  await button(p, "Decrease");
  await expect(role(p, "heading", /Total/)).toContainText("15,998");
  await p.reload();
  await expect(role(p, "heading", /Total/)).toContainText("15,998");
  await link(p, "Account");
  await button(p, "Sign out");
  await expect(role(p, "link", "Sign in")).toBeVisible();
  await p.goto(url + "/cart");
  await expect(role(p, "heading", "Sign in")).toBeVisible();
  await login(p, url, u);
  await link(p, "Cart");
  await link(p, /Checkout/);
  await expect(p.getByLabel("Full name")).toHaveValue("Mira Sen");
  await button(p, /Place order/);
  await expect(p.getByRole("alert").first()).toBeVisible();
  await fill(p, shipping);
  await button(p, /Place order/);
  await expect(role(p, "heading", "Thank you for your order")).toBeVisible();
  const [order] = await Order.find({ userId: user._id });
  expect(order.totalAmount).toBe(1599800);
  expect(order.items[0].quantity).toBe(2);
  expect(order.items[0].productId.equals(product._id)).toBe(true);
  expect(order.deliveryFee).toBe(0);
  expect((await Cart.findOne({ userId: user._id })).items).toHaveLength(0);
  expect((await Product.findById(product.id)).stock).toBe(product.stock - 2);
  await p.reload();
  await expect(p.getByText(order.orderNumber)).toBeVisible();
  await p.locator("main").getByText("My orders").click();
  await p.locator("main .line").click();
  p.once("dialog", (d) => d.accept());
  await button(p, "Cancel order");
  await expect(role(p, "heading", "Cancelled")).toBeVisible();
  expect((await Product.findById(product.id)).stock).toBe(product.stock);
  expect((await Order.findById(order.id)).paymentStatus).toBe("Void");
  record({
    browserName,
    subtotal: order.subtotal,
    stock: [product.stock, product.stock - 2, product.stock],
    cartLines: 0,
    history: ["Pending", "Cancelled"],
  });
});
