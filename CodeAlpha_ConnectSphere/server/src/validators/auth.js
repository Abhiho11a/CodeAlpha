import { z } from "zod";
export const name = z.string().trim().min(1).max(50),
  username = z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,25}$/)
    .refine((x) => !["search", "suggestions", "me"].includes(x));
export const credentials = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    password: z
      .string()
      .min(8)
      .refine((x) => Buffer.byteLength(x) <= 72),
  })
  .strict();
export const registration = credentials.extend({ username, displayName: name });
export const profile = z
  .object({
    displayName: name.optional(),
    bio: z.string().trim().max(240).optional(),
  })
  .strict();
