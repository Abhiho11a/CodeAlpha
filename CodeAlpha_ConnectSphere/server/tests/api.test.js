import { beforeAll, afterAll, it, expect } from "vitest";
import request from "supertest";
import { io } from "socket.io-client";
import { once } from "node:events";
import sharp from "sharp";
import { server, app } from "../src/app.js";
import { connect } from "../src/config/db.js";
import { Notification, User, Post } from "../src/models/index.js";
let stop, a, b, c, p, url;
const api = "/api/v1";
const data = (username) => ({
  username,
  displayName: username + " River",
  email: username + "@example.org",
  password: "Test-only-29",
});
function client() {
  return request.agent(server).set("X-Sphere", "1");
}
const register = async (u) => {
  const agent = client(),
    r = await agent
      .post(api + "/auth/register")
      .send(data(u))
      .expect(200);
  return {
    agent,
    id: r.body._id,
    cookie: r.headers["set-cookie"][0].split(";")[0],
  };
};
beforeAll(async () => {
  delete process.env.CLOUDINARY_URL;
  stop = await connect(true);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  url = "http://127.0.0.1:" + server.address().port;
  a = await register("alice");
  b = await register("bobby");
  c = await register("carla");
}, 120000);
afterAll(async () => {
  await app.locals.io.close();
  await stop?.();
});
it("normalizes unique identities, rejects roles and invalid login", async () => {
  const x = client();
  for (const extra of [
    { username: "ALICE" },
    { email: "ALICE@example.org" },
    { role: "admin" },
  ])
    await x
      .post(api + "/auth/register")
      .send({ ...data("other"), ...extra })
      .expect(extra.role ? 400 : 409);
  const { email, password } = data("alice");
  await x
    .post(api + "/auth/login")
    .send({ email, password: "incorrect" })
    .expect(401);
  await x
    .post(api + "/auth/login")
    .send({ email, password })
    .expect(200);
  await x.get(api + "/auth/me").expect(200);
  await request(server)
    .post(api + "/posts")
    .expect(403);
});
it("limits profile writes to self and hides email", async () => {
  await a.agent
    .patch(api + "/users/me")
    .send({ bio: "Hello" })
    .expect(200);
  await b.agent
    .patch(api + "/users/me")
    .send({ bio: "oops", _id: a.id })
    .expect(400);
  await b.agent
    .patch(api + "/users/alice")
    .send({ bio: "oops" })
    .expect(404);
  const u = (await b.agent.get(api + "/users/alice")).body;
  expect(u.bio).toBe("Hello");
  expect(u.email).toBeUndefined();
  expect(u.passwordHash).toBeUndefined();
  expect(
    (await b.agent.get(api + "/users/search?q=ALIC")).body.items[0]._id,
  ).toBe(a.id);
});
it("checks signatures, stores, serves and removes images", async () => {
  const png = await sharp({
    create: { width: 2, height: 2, channels: 3, background: "red" },
  })
    .png()
    .toBuffer();
  await a.agent
    .post(api + "/posts")
    .attach("media", Buffer.from("no"), "x.png")
    .expect(400);
  const { body } = await a.agent
    .post(api + "/posts")
    .attach("media", png, "x.png")
    .expect(200);
  await a.agent.get(body.media).expect(200);
  await a.agent.delete(api + "/posts/" + body._id).expect(200);
  await a.agent.get(body.media).expect(404);
});
it("enforces post ownership and edits", async () => {
  await a.agent
    .post(api + "/posts")
    .send({ content: " " })
    .expect(400);
  p =
    api +
    "/posts/" +
    (
      await a.agent
        .post(api + "/posts")
        .send({ content: "First" })
        .expect(200)
    ).body._id;
  await b.agent.patch(p).send({ content: "Oops" }).expect(403);
  await b.agent.delete(p).expect(403);
  await a.agent.patch(p).send({ content: "Revised" }).expect(200);
  expect(
    (await a.agent.get(api + "/feed/explore?q=Revised")).body.items,
  ).toHaveLength(1);
});
it("authenticates sockets, isolates rooms and persists one notification per like", async () => {
  const socket = (user) =>
    io(url, {
      forceNew: true,
      transports: ["websocket"],
      reconnection: false,
      extraHeaders: { Cookie: user?.cookie || "" },
    });
  const bad = socket(),
    alice = socket(a),
    eve = socket(c);
  try {
    await Promise.all([
      once(bad, "connect_error"),
      once(alice, "connect"),
      once(eve, "connect"),
    ]);
    let leaked = false;
    eve.on("notification:new", () => (leaked = true));
    eve.emit("join", a.id);
    const event = once(alice, "notification:new");
    for (let i = 0; i < 2; i++) await b.agent.put(p + "/like").expect(200);
    const [n] = await event;
    expect(n.recipientId).toBe(a.id);
    expect(await Notification.countDocuments()).toBe(1);
    expect((await b.agent.get(p)).body).toMatchObject({
      liked: true,
      likes: 1,
    });
    await b.agent.patch(api + "/notifications/" + n._id + "/read").expect(404);
    await a.agent.patch(api + "/notifications/" + n._id + "/read").expect(200);
    expect((await a.agent.get(api + "/notifications")).body.unread).toBe(0);
    for (let i = 0; i < 2; i++) await b.agent.delete(p + "/like").expect(200);
    expect((await b.agent.get(p)).body.likes).toBe(0);
    expect(leaked).toBe(false);
  } finally {
    bad.close();
    alice.close();
    eve.close();
  }
});
it("checks comment ownership and derives counts", async () => {
  const path =
    api +
    "/comments/" +
    (
      await b.agent
        .post(p + "/comments")
        .send({ content: "Hi" })
        .expect(200)
    ).body._id;
  await a.agent.delete(path).expect(403);
  await b.agent.patch(path).send({ content: "Hey" }).expect(200);
  expect((await a.agent.get(p)).body.comments).toBe(1);
  await b.agent.delete(path).expect(200);
  expect((await a.agent.get(p)).body.comments).toBe(0);
});
it("deduplicates follows and paginates a personalized timeline with ties", async () => {
  const path = api + "/users/" + a.id + "/follow";
  await a.agent.put(path).expect(400);
  for (let i = 0; i < 2; i++) await b.agent.put(path).expect(200);
  expect((await a.agent.get(api + "/users/alice")).body.followers).toBe(1);
  const createdAt = new Date();
  await Post.insertMany(
    [a, b, a, c].map((u) => ({ authorId: u.id, content: "hello", createdAt })),
  );
  let cursor = "",
    items = [];
  do {
    const r = await b.agent
      .get(api + "/feed/home?limit=2" + cursor)
      .expect(200);
    items.push(...r.body.items);
    cursor = r.body.next ? "&cursor=" + r.body.next : "";
  } while (cursor && items.length < 10);
  expect(items).toHaveLength(4);
  expect(new Set(items.map((x) => x._id)).size).toBe(4);
  expect(items.some((x) => x.authorId === c.id)).toBe(false);
  await b.agent.delete(path).expect(200);
  expect((await b.agent.get(api + "/feed/home")).body.items).toHaveLength(1);
});
it("deletes content, blocks suspended accounts and revokes sessions", async () => {
  await a.agent.delete(p).expect(200);
  await a.agent.get(p).expect(404);
  await User.updateOne({ _id: c.id }, { accountStatus: "disabled" });
  await c.agent.get(api + "/auth/me").expect(401);
  await a.agent.post(api + "/auth/logout").expect(200);
  await request(server)
    .get(api + "/auth/me")
    .set("Cookie", a.cookie)
    .expect(401);
});

it("replaces avatar and cover safely and rejects oversized attachments", async () => {
  const img = await sharp({
    create: { width: 4, height: 4, channels: 3, background: "blue" },
  })
    .png()
    .toBuffer();
  const upload = () =>
    b.agent
      .patch(api + "/users/me")
      .field("displayName", "Bob")
      .attach("avatar", img, "pic.png")
      .attach("coverImage", img, "cover.png")
      .expect(200);
  const { body } = await upload();
  await b.agent.get(body.avatar).expect(200);
  await b.agent.get(body.coverImage).expect(200);
  const replacement = await upload();
  await b.agent.get(body.avatar).expect(404);
  await b.agent.get(body.coverImage).expect(404);
  await b.agent
    .post(api + "/posts")
    .attach("media", Buffer.alloc(5242881), "big.png")
    .expect(413);
  const { discard } = await import("../src/services/media.js");
  await discard(replacement.body.avatar);
  await discard(replacement.body.coverImage);
});
