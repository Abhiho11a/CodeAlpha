import { Notification } from "../models/index.js";
import { attach, check, page } from "../utils/page.js";
export async function notify(req, recipientId, type, resourceId) {
  if (req.user.id === String(recipientId)) return;
  const event = await Notification.create({
    senderId: req.user.id,
    recipientId,
    type,
    resourceType: type === "follow" ? "user" : "post",
    resourceId,
  });
  req.app.locals.io.to(String(recipientId)).emit("notification:new", event);
}
export async function notifications(req) {
  const recipientId = req.user.id;
  return {
    ...(await page(Notification, { recipientId }, req, (rows) =>
      attach(rows, "senderId"),
    )),
    unread: await Notification.countDocuments({ recipientId, isRead: false }),
  };
}
export async function read(req) {
  const filter = { recipientId: req.user.id };
  if (req.params.notificationId) filter._id = req.params.notificationId;
  const result = await Notification.updateMany(filter, { isRead: true });
  check(!filter._id || result.matchedCount, 404, "Notification unavailable");
  req.app.locals.io.to(req.user.id).emit("notification:read");
  return { ok: true };
}
