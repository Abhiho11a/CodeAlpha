import { connect } from "../src/config/db.js";
import {
  User,
  Post,
  Comment,
  Follow,
  Like,
  Notification,
} from "../src/models/index.js";
import { randomBytes, createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import bcrypt from "bcryptjs";
if (
  process.env.NODE_ENV === "production" ||
  (process.env.MONGODB_URI && process.env.ALLOW_DEMO_SEED !== "yes")
)
  throw Error("Use a development database and opt in to external seeding");
let password = process.env.DEMO_PASSWORD;
if (!password) {
  password = randomBytes(18).toString("hex");
  writeFileSync(".env", "\nDEMO_PASSWORD=" + password + "\n", {
    flag: "a",
    mode: 0o600,
  });
}
if (password.length < 8 || Buffer.byteLength(password) > 72)
  throw Error("Invalid demo password");
const stop = await connect();
const stories = [
  [
    "Mira Vale",
    "Urban sketcher",
    "Filled my last page with the old bookshop on King Street.",
    "Trying a week of drawing only in blue ink.",
    "The library agreed to host our next sketch walk!",
    "Found a tiny courtyard behind the station. Bring watercolors on Sunday.",
  ],
  [
    "Theo Park",
    "Trail runner",
    "The east loop is open again after the rain.",
    "First 10K without stopping today!",
    "Packing dates and almonds for tomorrowâ€™s long run.",
    "Sunrise at the reservoir was worth the early alarm.",
  ],
  [
    "Nila Roy",
    "Home cook",
    "Made lemon rice with peanuts and fresh curry leaves.",
    "My first sourdough finally rose overnight.",
    "What do you make with leftover roasted carrots?",
    "Sunday lunch is a giant pot of dal and warm bread.",
  ],
  [
    "Owen Lake",
    "Bird watcher",
    "Spotted two kingfishers at the footbridge.",
    "Learning to tell the local warblers apart by ear.",
    "The swifts are back above the market.",
    "Taking binoculars to the wetlands this weekend.",
  ],
  [
    "Lea Chen",
    "Ceramic artist",
    "Opened the kiln to twelve perfect bowls.",
    "Testing a speckled sea green glaze.",
    "My studio shelves are finally up.",
    "Teaching a pinch pot class for beginners on Friday.",
  ],
  [
    "Jay Moss",
    "Indie developer",
    "Just shipped keyboard shortcuts in my notes app.",
    "Converted the garden club site to plain HTML. So fast!",
    "Spent lunch debugging a missing return.",
    "Built a little timer for my coffee routine.",
  ],
  [
    "Ana Birch",
    "Community gardener",
    "Our courtyard tomatoes are turning red.",
    "I have spare basil seedlings for anyone nearby.",
    "Finally put up a rain barrel.",
    "The bees have found the lavender!",
  ],
  [
    "Sam Reed",
    "Jazz guitarist",
    "Learned my first full solo by ear.",
    "Open jam at the cafÃ© starts at seven.",
    "Switching to lighter strings for a few weeks.",
    "Recorded a duet with my brother today.",
  ],
  [
    "Ira Bell",
    "Book collector",
    "A used atlas came with a pressed fern inside.",
    "Starting a neighborhood book exchange.",
    "What short novel would you take on a train?",
    "Read the last chapter twice. What an ending.",
  ],
  [
    "Kai Stone",
    "Cyclist",
    "The new riverside bike lane goes all the way to the mill.",
    "Fixed a flat in under ten minutes.",
    "Planning a slow ride to the orchard.",
    "Picked up lights for the evening commute.",
  ],
  [
    "Zoe Fern",
    "Film photographer",
    "Developed a roll from the coast. All fog and fishing boats.",
    "Borrowed a medium format camera for a portrait session.",
    "Golden hour arrived early today.",
    "Putting together a zine of shop windows.",
  ],
  [
    "Ravi Day",
    "Woodworker",
    "The desk is sanded and ready for oil.",
    "Made a stool from a single offcut.",
    "Restored my grandfatherâ€™s old workbench.",
    "Trying maple for the next set of shelves.",
  ],
  [
    "Noa Grey",
    "Science teacher",
    "The class built a solar oven today.",
    "Clear skies for our telescope night!",
    "Making a scale model of the moon with clay.",
    "A student asked how clouds weigh so much. Great start to the day.",
  ],
  [
    "Eli West",
    "Pianist",
    "Practiced the tricky passage at half speed.",
    "Found a piano in the station lobby.",
    "Working on a quiet waltz for winter.",
    "First rehearsal with the string quartet tonight.",
  ],
  [
    "Luna Ray",
    "Pattern designer",
    "Drawing repeat patterns from fallen leaves.",
    "My scarf samples arrived this morning.",
    "Trying mustard yellow with deep plum.",
    "Printed my first two-color linocut.",
  ],
];
const key = (s) =>
  createHash("sha256")
    .update("sphere-demo:" + s)
    .digest("hex")
    .slice(0, 24);
const uid = (i) => key("user" + i),
  date = (i) => new Date(Date.now() - i * 3600000);
async function put(M, filter, obj) {
  await M.updateOne(
    filter,
    { $setOnInsert: obj },
    { upsert: true, timestamps: false },
  );
}
try {
  const passwordHash = await bcrypt.hash(password, 12);
  for (const [i, [displayName, bio]] of stories.entries()) {
    const username = "demo_" + displayName.split(" ")[0].toLowerCase();
    await User.updateOne(
      { _id: uid(i), email: username + "@example.test" },
      {
        $set: { passwordHash },
        $setOnInsert: {
          username,
          displayName,
          bio: bio + " Â· Fictional demo account",
          createdAt: date(900 + i),
        },
      },
      { upsert: true },
    );
  }
  for (const [i, story] of stories.entries()) {
    for (let j = 1; j <= 5; j++)
      await put(
        Follow,
        { followerId: uid(i), followingId: uid((i + j) % 15) },
        { createdAt: date(800 + j) },
      );
    for (let k = 0; k < 4; k++) {
      const postId = key("post" + i + "-" + k),
        authorId = uid(i),
        createdAt = date(1 + k * 15 + i),
        senderId = uid((i + 14) % 15);
      await put(
        Post,
        { _id: postId },
        { authorId, content: story[2 + k], createdAt, updatedAt: createdAt },
      );
      for (let j = 1; j <= 3; j++)
        await put(
          Like,
          { postId, userId: uid((i + 15 - j) % 15) },
          { createdAt },
        );
      await put(
        Comment,
        { _id: key("comment" + postId) },
        {
          postId,
          authorId: senderId,
          content: [
            "Would love to see a photo!",
            "Thanks for sharing this update.",
            "Letâ€™s talk about this over coffee.",
            "Looking forward to your next update.",
          ][(k + i) % 4],
          createdAt,
          updatedAt: createdAt,
        },
      );
      await put(
        Notification,
        { _id: key("activity" + postId) },
        {
          recipientId: authorId,
          senderId,
          resourceId: postId,
          resourceType: "post",
          type: k % 2 ? "like" : "comment",
          createdAt,
        },
      );
    }
  }
  for (const m of [User, Post, Like, Comment, Follow, Notification])
    console.log(m.modelName, await m.countDocuments());
  console.log(
    "Fictional account demo_mira@example.test Â· password from DEMO_PASSWORD in .env",
  );
} finally {
  await stop();
}
