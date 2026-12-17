import "dotenv/config";
import { randomBytes } from "node:crypto";
export const prod = process.env.NODE_ENV === "production",
  origin = process.env.CLIENT_ORIGIN || "http://localhost:5187",
  secret = process.env.JWT_SECRET || randomBytes(48).toString("hex");
if (
  prod &&
  (!process.env.MONGODB_URI ||
    !process.env.JWT_SECRET ||
    secret.length < 32 ||
    !origin.startsWith("https://"))
)
  throw Error("Configure production environment");
