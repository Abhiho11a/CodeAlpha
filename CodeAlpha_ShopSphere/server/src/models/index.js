import mongoose from "mongoose";
const { Schema } = mongoose,
  id = Schema.Types.ObjectId,
  unique = { type: String, required: true, unique: true },
  amount = { type: Number, min: 0, validate: Number.isSafeInteger };
function model(name, fields, indexes = []) {
  const schema = new Schema(fields, {
    timestamps: true,
    optimisticConcurrency: ["Product", "Category"].includes(name),
  });
  for (const index of indexes) schema.index(...index);
  return mongoose.model(name, schema);
}
export const User = model("User", {
  name: String,
  email: { ...unique, lowercase: true, trim: true },
  accountStatus: { type: String, select: false },
  passwordHash: { type: String, select: false, required: true },
  role: { type: String, enum: ["customer", "admin"], default: "customer" },
  phone: String,
  avatar: String,
  addresses: [String],
  version: { type: Number, default: 0 },
});
export const Category = model("Category", {
  name: String,
  slug: unique,
  description: String,
  isActive: { type: Boolean, default: true },
});
export const Product = model(
  "Product",
  {
    name: String,
    slug: unique,
    sku: unique,
    categoryId: { type: id, ref: "Category", index: true },
    images: [String],
    description: String,
    specifications: String,
    price: amount,
    discountPrice: {
      ...amount,
      validate: (v) => v == null || Number.isSafeInteger(v),
    },
    stock: amount,
    isActive: { type: Boolean, default: true },
  },
  [[{ name: "text", description: "text" }]],
);
export const Cart = model("Cart", {
  userId: { type: id, unique: true },
  items: [{ productId: id, quantity: { type: Number, min: 1, max: 99 } }],
});
export const Order = model(
  "Order",
  {
    orderNumber: unique,
    userId: id,
    items: {
      type: [
        {
          productId: id,
          productName: String,
          image: String,
          unitPrice: amount,
          quantity: Number,
        },
      ],
      immutable: true,
    },
    subtotal: amount,
    deliveryFee: amount,
    totalAmount: amount,
    shippingAddress: {
      name: String,
      phone: String,
      address: String,
      city: String,
      state: String,
      postalCode: String,
    },
    paymentMethod: String,
    paymentStatus: String,
    orderStatus: String,
    statusHistory: [{ status: String, at: Date }],
    idempotencyKey: String,
  },
  [
    [{ userId: 1, idempotencyKey: 1 }, { unique: true }],
    [{ userId: 1, createdAt: -1 }],
  ],
);
export async function connect(uri) {
  await mongoose.connect(uri);
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
}
