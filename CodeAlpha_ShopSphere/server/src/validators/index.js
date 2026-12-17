import { z } from "zod";
export const id = z.string().regex(/^[a-f0-9]{24}$/i),
  short = z.string().trim().min(1).max(100),
  phone = z.string().regex(/^\d{10}$/);
export const login = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z
    .string()
    .min(8)
    .refine((p) => Buffer.byteLength(p) <= 72, "Maximum 72 bytes"),
});
export const register = login
  .extend({ name: short, confirmPassword: z.string() })
  .strict()
  .refine((v) => v.password === v.confirmPassword, "Passwords must match");
export const profile = z.object({
  name: short,
  phone: phone.or(z.literal("")),
  addresses: z.array(z.string().max(300)).max(5),
});
