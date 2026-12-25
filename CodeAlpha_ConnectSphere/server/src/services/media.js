import multer from "multer";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { v2 as cloud } from "cloudinary";
import { getStore } from "@netlify/blobs";
import "../config/env.js";
import { check } from "../utils/page.js";
const blobStore = () => getStore("uploads");
const useBlobs = () => process.env.STORAGE_DRIVER === "netlify-blobs";
export const upload = multer({
  limits: { fileSize: 5 * 1024 * 1024, files: 2, fields: 4 },
});
export async function save(file) {
  if (!file) return;
  const image = sharp(file.buffer, { limitInputPixels: 24000000 });
  let data;
  try {
    const { format } = await image.metadata();
    if (
      ["jpeg", "png", "webp"].includes(format) &&
      file.mimetype === "image/" + format
    )
      data = await image
        .rotate()
        .resize({
          width: 1920,
          height: 1920,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp()
        .toBuffer();
  } catch {
    data = null;
  }
  check(data, 400, "Use a valid JPEG, PNG or WebP");
  const id = randomUUID();
  if (process.env.CLOUDINARY_URL)
    return new Promise((resolve, reject) =>
      cloud.uploader
        .upload_stream({ public_id: id }, (err, r) =>
          err ? reject(err) : resolve(r.secure_url),
        )
        .end(data),
    );
  if (useBlobs()) {
    await blobStore().set(id + ".webp", data);
    return "/uploads/" + id + ".webp";
  }
  await mkdir("uploads", { recursive: true });
  await writeFile("uploads/" + id + ".webp", data);
  return "/uploads/" + id + ".webp";
}
export async function discard(path) {
  if (!path) return;
  if (/^\/uploads\/[a-f0-9-]{36}\.webp$/.test(path)) {
    if (useBlobs())
      await blobStore()
        .delete(path.split("/").pop())
        .catch(() => {});
    else await unlink("." + path).catch(() => {});
  } else if (path.startsWith("https://res.cloudinary.com/"))
    await cloud.uploader
      .destroy(path.split("/").pop().split(".")[0])
      .catch(() => {});
}
