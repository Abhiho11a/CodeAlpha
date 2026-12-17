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
import {
  Cart,
  Order,
  Product,
  User,
  Category,
} from "../../server/src/models/index.js";
import AxeBuilder from "@axe-core/playwright";
const accept = (p) => p.once("dialog", (d) => d.accept());
test("E02 staff catalogue, cross-user fulfilment and dashboard reconciliation", async ({
  page: a,
  browser,
  store: { url, admin },
  monitor,
}) => {
  const context = await browser.newContext();
  monitor.watch(context);
  const p = await context.newPage();
  await login(a, url, admin);
  await link(a, "Admin");
  await link(a, "categories");
  await fill(a, { Name: "Workspace", Description: "Desk accessories" });
  await button(a, "Save");
  const line = (page, text) => page.locator(".line").filter({ hasText: text });
  await expect(line(a, "Workspace")).toBeVisible();
  await button(line(a, "Workspace"), "Edit");
  await fill(a, { Description: "Desk and office" });
  await button(a, "Save");
  await expect
    .poll(
      async () => (await Category.findOne({ name: "Workspace" })).description,
    )
    .toBe("Desk and office");
  await link(a, "products");
  await fill(a, {
    Name: "Studio speaker",
    Description: "Portable music",
    SKU: "QA-STUDIO",
    Specifications: "Bluetooth",
    Stock: "5",
    "Price ₹": "1500",
    "Sale price ₹ (optional)": "1200",
  });
  await a.getByLabel(/Image paths/).fill("/images/99-1.webp");
  await role(a, "combobox", "Category").selectOption({ label: "Workspace" });
  await button(a, "Save");
  const row = line(a, "Studio speaker");
  await expect(row).toContainText("1,200");
  const product = await Product.findOne({ sku: "QA-STUDIO" });
  expect(
    product.categoryId.equals(
      (await Category.findOne({ name: "Workspace" }))._id,
    ),
  ).toBeTruthy();
  await login(p, url, identity(), true);
  await link(p, "Workspace");
  await expect(p.locator("article")).toContainText("1,200");
  await button(row, "Edit");
  await fill(a, { "Sale price ₹ (optional)": "1100" });
  await button(a, "Save");
  await expect(row).toContainText("1,100");
  await p.reload();
  await expect(p.locator("article")).toContainText("1,100");
  await button(p, /Add Studio/);
  await expect(role(p, "link", "Cart").locator("b")).toHaveText("1");
  accept(a);
  await button(row, "Deactivate");
  await expect(row).toContainText("Restore");
  await p.reload();
  await expect(p.getByText(/No products found/)).toBeVisible();
  await link(p, "Cart");
  await expect(p.getByText("Unavailable product")).toBeVisible();
  await expect(role(p, "link", /Checkout/)).toHaveCount(0);
  accept(a);
  await button(row, "Restore");
  await expect(row).toContainText("Deactivate");
  await p.reload();
  await link(p, /Checkout/);
  await fill(p, shipping);
  await button(p, /Place order/);
  await expect(role(p, "heading", "Pending")).toBeVisible();
  const order = await Order.findOne({ "items.productId": product._id });
  expect(order.totalAmount).toBe(110000);
  await link(a, "orders");
  await line(a, order.orderNumber.slice(0, 8)).click();
  for (const status of ["Confirmed", "Processing", "Shipped", "Delivered"]) {
    accept(a);
    await button(a, "Mark " + status);
    await expect(role(a, "heading", status)).toBeVisible();
  }
  await p.reload();
  await expect(role(p, "heading", "Delivered")).toBeVisible();
  await expect(role(p, "button", "Cancel order")).toHaveCount(0);
  await link(a, "Admin");
  const all = await Order.find(),
    products = await Product.find(),
    low = products.filter((v) => v.isActive && v.stock <= 5);
  const totals = [
    products.length,
    await User.countDocuments({ role: "customer" }),
    all.length,
    all
      .filter((o) => o.orderStatus === "Delivered")
      .reduce((n, o) => n + o.totalAmount, 0) / 100,
  ];
  await expect(a.locator(".cards h2")).toHaveCount(4);
  expect(
    (await a.locator(".cards h2").allTextContents()).map((t) =>
      Number(t.replace(/[₹,]/g, "")),
    ),
  ).toEqual(totals);
  const lines = a.locator("main .stack > p");
  await expect(lines).toHaveCount(low.length);
  expect((await lines.allTextContents()).sort()).toEqual(
    low.map((v) => v.name + " · " + v.stock).sort(),
  );
  record({
    totals,
    low: low.length,
    statuses: (await Order.findById(order.id)).statusHistory.map(
      (h) => h.status,
    ),
  });
  await shot(a, "dashboard");
  await link(a, "categories");
  accept(a);
  await button(line(a, "Workspace"), "Deactivate");
  await expect(line(a, "Workspace")).toContainText("Restore");
  accept(a);
  await button(line(a, "Workspace"), "Restore");
  await expect(line(a, "Workspace")).toContainText("Deactivate");
  await context.close();
});
test("E03 keyboard, session boundaries, offline retry and cart clear", async ({
  page: p,
  store: { url },
  context,
}) => {
  await p.goto(url + "/missing");
  await expect(role(p, "heading", "Page not found")).toBeVisible();
  await link(p, "Return home");
  await p.keyboard.press("Tab");
  await expect(p.locator(":focus")).toHaveCount(1);
  await p.getByLabel("Search products").fill("no matching product");
  await p.keyboard.press("Enter");
  await expect(p.getByText(/No products found/)).toBeVisible();
  await p.goBack();
  await expect(role(p, "heading", "Featured picks")).toBeVisible();
  await p.goForward();
  await expect(p.getByText(/No products found/)).toBeVisible();
  const u = identity();
  await login(p, url, u, true);
  await p.goto(url + "/admin");
  await expect(role(p, "heading", "Featured picks")).toBeVisible();
  await button(p, /Add Puma/);
  await link(p, "Cart");
  await expect(role(p, "button", "Clear cart")).toBeVisible();
  p.once("dialog", (d) => d.dismiss());
  await button(p, "Clear cart");
  await expect(role(p, "button", "Clear cart")).toBeVisible();
  accept(p);
  await button(p, "Clear cart");
  await expect(role(p, "heading", "Your cart is empty")).toBeVisible();
  expect(
    (
      await Cart.findOne({
        userId: (await User.findOne({ email: u.email })).id,
      })
    ).items,
  ).toHaveLength(0);
  await context.setOffline(true);
  await link(p, "Browse products →");
  await expect(role(p, "button", "Retry").first()).toBeVisible();
  await context.setOffline(false);
  await role(p, "button", "Retry").first().click();
  await expect(p.locator("article").first()).toBeVisible();
  const other = await context.newPage();
  await other.goto(url + "/profile");
  await expect(
    other.getByLabel("Email").or(other.getByText(u.email)),
  ).toBeVisible();
  await link(p, "Account");
  await button(p, "Sign out");
  await expect(role(p, "link", "Sign in")).toBeVisible();
  await p.goBack();
  await expect(role(p, "link", "Sign in")).toBeVisible();
  await other.bringToFront();
  await expect(other.getByText(u.email)).toHaveCount(0);
  await other.close();
});
test("E04 responsive routes, image loading and axe AA", async ({
  page: p,
  store: { url, admin },
}) => {
  const sizes = [
    [360, 800],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ];
  const product = await Product.findOne({ sku: "DEMO-90" });
  const issues = [];
  async function inspect(path, ready) {
    await p.goto(url + path);
    await expect(p.locator("main").getByText(ready).first()).toBeVisible();
    const name =
      path
        .replace(/\/[a-f0-9]{24}$/, "/detail")
        .replaceAll("/", "-")
        .slice(1) || "home";
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      const result = await p.evaluate(async () => {
        await Promise.all([...document.images].map((i) => i.decode()));
        return {
          width: document.documentElement.scrollWidth,
          images: document.images.length,
          wrappedPrices: [
            ...document.querySelectorAll(".line > strong"),
          ].filter(
            (el) =>
              el.offsetHeight > parseFloat(getComputedStyle(el).lineHeight) + 1,
          ).length,
          small: [...document.querySelectorAll("button,input,select")].filter(
            (e) =>
              e.offsetWidth && Math.min(e.offsetWidth, e.offsetHeight) < 24,
          ).length,
        };
      });
      record({ name, width, height, ...result, viewport: width });
      if (result.width > width + 1 || result.small || result.wrappedPrices)
        issues.push({ name, width, result });
      if (width === 360 || name === "home") await shot(p, name + width);
    }
    const scan = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const violations = scan.violations.map((v) => [
      v.id,
      v.nodes.length,
      v.nodes[0].target,
    ]);
    record({ name, axe: violations, checks: scan.passes.length });
    if (violations.length) issues.push({ name, violations });
  }
  await inspect("/", /Featured picks/);
  await inspect("/login", /New here/);
  await inspect("/register", /Already registered/);
  await inspect("/shop", /Puma Future/);
  await inspect("/products/" + product.id, /Specifications/);
  await login(p, url, admin);
  await button(p, /Add Puma/);
  await expect(role(p, "link", "Cart").locator("b")).toHaveText("1");
  await inspect("/profile", /Default address/);
  await inspect("/cart", /Clear cart/);
  await inspect("/checkout", /Delivery details/);
  await fill(p, shipping);
  await button(p, /Place order/);
  await expect(role(p, "heading", "Pending")).toBeVisible();
  const key = p.url().split("/").pop();
  await inspect("/confirmation/" + key, /Thank you/);
  await inspect("/orders", /Pending/);
  await inspect("/orders/" + key, /Pending/);
  await inspect("/admin", /Recent orders/);
  await inspect("/admin/products", /Edit/);
  await inspect("/admin/categories", /Edit/);
  await inspect("/admin/orders", /Pending/);
  expect(issues).toEqual([]);
});

test("E05 changed checkout quote requires renewed consent", async ({
  page: p,
  store: { url, admin },
  playwright,
}) => {
  const u = identity(),
    back = await playwright.request.newContext({
      baseURL: url + "/api/v1/",
      extraHTTPHeaders: { "X-Shop": "1" },
    });
  expect((await back.post("auth/login", { data: admin })).status()).toBe(200);
  await login(p, url, u, true);
  await button(p, /Add Apple Watch/);
  await link(p, "Cart");
  await link(p, /Checkout/);
  await fill(p, shipping);
  const product = await Product.findOne({ sku: "DEMO-106" });
  await expect(role(p, "button", /Place order/)).toContainText("26,999");
  expect(
    (
      await back.patch("products/" + product.id, { data: { price: 2800000 } })
    ).status(),
  ).toBe(200);
  const response = p.waitForResponse(
    (r) => r.url().endsWith("/orders") && r.request().method() === "POST",
  );
  await button(p, /Place order/);
  const status = (await response).status();
  const orders = await Order.find({
    userId: (await User.findOne({ email: u.email })).id,
  });
  record({
    displayed: 2699900,
    status,
    committed: orders.map((o) => o.totalAmount),
  });
  await back.dispose();
  expect(status).toBe(409);
  expect(orders).toHaveLength(0);
  await expect(role(p, "button", /Place order/)).toContainText("28,000");
});
test("E06 sign-out invalidates another open profile tab", async ({
  page: p,
  context,
  store: { url },
}) => {
  const u = identity();
  await login(p, url, u, true);
  const other = await context.newPage();
  await other.goto(url + "/profile");
  await expect(other.getByText(u.email)).toBeVisible();
  await link(p, "Account");
  await button(p, "Sign out");
  await expect(role(p, "link", "Sign in")).toBeVisible();
  await expect(role(other, "heading", "Sign in")).toBeVisible();
  await other.close();
});
test("E07 stale manager edit cannot restore sold inventory", async ({
  page: p,
  store: { url, admin },
  playwright,
}) => {
  await login(p, url, admin);
  await p.goto(url + "/admin/products");
  await button(p.locator(".line").filter({ hasText: "Puma" }), "Edit");
  const old = await p.getByLabel("Stock").inputValue();
  const buyer = await playwright.request.newContext({
    baseURL: url + "/api/v1/",
    extraHTTPHeaders: { "X-Shop": "1" },
  });
  const u = identity();
  expect(
    (
      await buyer.post("auth/register", {
        data: { ...u, name: "Leena", confirmPassword: u.password },
      })
    ).status(),
  ).toBe(201);
  const item = await Product.findOne({ sku: "DEMO-90" });
  expect(
    (
      await buyer.post("cart/items", {
        data: { productId: item.id, quantity: 1 },
      })
    ).status(),
  ).toBe(200);
  expect(
    (
      await buyer.post("orders", {
        data: {
          idempotencyKey: crypto.randomUUID(),
          paymentMethod: "COD",
          shippingAddress: {
            name: "Leena",
            phone: "9000000000",
            address: "Demo Lane",
            city: "Pune",
            state: "MH",
            postalCode: "411001",
          },
        },
      })
    ).status(),
  ).toBe(201);
  await buyer.dispose();
  await fill(p, { Description: "Changed after sale" });
  const response = p.waitForResponse((r) => r.request().method() === "PATCH");
  await button(p, "Save");
  const status = (await response).status(),
    actual = (await Product.findById(item.id)).stock;
  record({ old, status, expectedStock: Number(old) - 1, actual });
  expect(actual).toBe(Number(old) - 1);
  expect(status).toBe(409);
});
test("E08 interrupted checkout response recovers one persisted receipt", async ({
  page: p,
  store: { url },
}) => {
  const u = identity();
  await login(p, url, u, true);
  await button(p, /Add Apple AirPods Max/);
  await link(p, "Cart");
  await link(p, /Checkout/);
  await fill(p, shipping);
  let release;
  const resume = new Promise((resolve) => {
    release = resolve;
  });
  let committed;
  const stored = new Promise((resolve) => {
    committed = resolve;
  });
  await p.route(
    "**/api/v1/orders",
    async (route) => {
      const response = await route.fetch();
      committed(response.status());
      await resume;
      await route.abort("failed");
    },
    { times: 1 },
  );
  await button(p, /Place order/);
  expect(await stored).toBe(201);
  await expect(role(p, "button", /Place order/)).toBeDisabled();
  release();
  await expect(p.getByRole("status")).toContainText(
    /Failed|network|connection|offline|fetch/i,
  );
  await button(p, /Place order/);
  await expect(role(p, "heading", "Thank you for your order")).toBeVisible();
  await p.reload();
  await expect(role(p, "heading", "Pending")).toBeVisible();
  const user = await User.findOne({ email: u.email });
  expect(await Order.countDocuments({ userId: user.id })).toBe(1);
  expect((await Cart.findOne({ userId: user.id })).items).toHaveLength(0);
});
test("E09 invalid forms, expired session, zero stock and empty search", async ({
  page: p,
  store: { url },
  context,
}) => {
  await p.goto(url + "/register");
  await button(p, "Create account");
  await expect(p.getByRole("alert").first()).toBeVisible();
  const u = identity();
  await fill(p, {
    Name: "Ravi Sen",
    Email: u.email,
    Password: u.password,
    "Confirm password": "mismatch",
  });
  await button(p, "Create account");
  await expect(p.getByText("Passwords must match")).toBeVisible();
  await fill(p, { "Confirm password": u.password });
  await button(p, "Create account");
  await expect(role(p, "link", "Account")).toBeVisible();
  const unavailable = await Product.findOne({ stock: 0 });
  await p.goto(url + "/products/" + unavailable._id);
  await expect(role(p, "button", "Add to cart")).toBeDisabled();
  await link(p, "ShopSphere");
  await context.clearCookies();
  await button(p, /Add Apple AirPods Max/);
  await expect(role(p, "link", "Sign in")).toBeVisible();
  await p.goto(url + "/orders");
  await expect(role(p, "heading", "Sign in")).toBeVisible();
  await fill(p, { Email: u.email, Password: identity().password });
  await button(p, "Sign in");
  await expect(p.getByRole("status")).toHaveText("Invalid email or password");
});
test("E10 Vite development proxy and nested refresh", async ({
  page: p,
  store: { url },
}) => {
  const { createServer } = await import("vite");
  const vite = await createServer({
    root: "client",
    server: { host: "127.0.0.1", port: 0, proxy: { "/api": url } },
  });
  try {
    await vite.listen();
    const origin = "http://127.0.0.1:" + vite.httpServer.address().port;
    const health = await p.request.get(origin + "/api/v1/health");
    expect((await health.json()).data.ready).toBeTruthy();
    const item = await Product.findOne({ sku: "DEMO-90" });
    await p.goto(origin + "/products/" + item.id);
    await expect(role(p, "heading", item.name)).toBeVisible();
    await p.reload();
    await expect(role(p, "heading", item.name)).toBeVisible();
    await expect(p.locator("article")).toHaveCount(4);
    await p.evaluate(() =>
      Promise.all([...document.images].map((i) => i.decode())),
    );
    await p.close();
    record({ vite: origin, api: url, health: health.status() });
  } finally {
    await vite.close();
  }
});
