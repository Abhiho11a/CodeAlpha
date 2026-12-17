import { z } from 'zod'
export const id = z.string().regex(/^[a-f0-9]{24}$/),
  name = z.string().trim().min(1).max(100),
  email = z.string().trim().toLowerCase().email().max(254)
export const password = z
  .string()
  .min(10)
  .refine((s) => Buffer.byteLength(s) <= 72)
export const role = z.enum(['Manager', 'Member']),
  version = z.number().int().nonnegative(),
  date = z.union([z.iso.date(), z.literal('')])
const description = z.string().max(5000)
export const project = z.strictObject({
  name,
  description: description.default(''),
  status: z
    .enum(['Planning', 'Active', 'On Hold', 'Completed', 'Archived'])
    .default('Active'),
  startDate: date.default(''),
  dueDate: date.default(''),
})
export const task = z.strictObject({
  title: name,
  description: description.default(''),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).default('Medium'),
  labels: z.array(z.string().trim().min(1).max(32)).max(12).default([]),
  dueDate: date.default(''),
  assigneeId: id.nullable().default(null),
})
export const column = z.strictObject({
  name,
  semanticStatus: z.enum(['todo', 'working', 'review', 'done']),
})
export const comment = z.strictObject({
  content: z.string().trim().min(1).max(3000),
})
export function parsePatch(schema, body) {
  check(Object.keys(body).length > 0, 400, 'Provide at least one field')
  return schema.partial().parse(body)
}
export function check(ok, status = 403, message = 'Permission denied') {
  if (!ok) throw Object.assign(new Error(message), { status })
}
export function found(value) {
  check(value, 404, 'Resource not found')
  return value
}
