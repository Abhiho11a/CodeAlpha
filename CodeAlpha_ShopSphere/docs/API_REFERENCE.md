# REST contract
Prefix /api/v1. Success returns {data}, errors return {error} with a message. JSON writes require X-Shop: 1. Authentication uses a session cookie. Public reads cover catalogue and health. Product and category mutations and /admin require admin. Cart and order access requires authentication.

Send JSON with Content-Type application/json, up to 32 KiB. Browser writes must match ORIGIN. The HttpOnly SameSite=Lax cookie expires in eight hours. IDs are 24 hexadecimal characters. Monetary amounts are integer paise. All methods return 200 except registration, product/category creation and checkout, which return 201. Malformed data returns 400, missing authentication 401, forbidden operations 403, unknown or unowned records 404, duplicate values or business conflicts 409, oversized payloads 413 and throttling 429. Unexpected failures return a sanitized 500. Health may return 503.

## Public and account
Method and path | Body or query | data
---|---|---
GET /health | none | {ready:true}
POST /auth/register | name, email, password, confirmPassword | user and session cookie
POST /auth/login | email, password | user and session cookie
GET /auth/me | session | user without hash
PATCH /auth/me | name, phone, addresses | updated user
POST /auth/logout | session | true and cookie removal
GET /categories | none | active category array
GET /products | q, category ID, min, max, sort, page, limit | {items,total,page,limit}
GET /products/:id | none | active product

Names and search strings are trimmed to 1–100 characters. Email is lowercase and unique. Passwords require at least eight characters and at most 72 UTF-8 bytes. Registration rejects unexpected fields. Phone may be blank in profile. Addresses are up to five street strings of at most 300 characters. Login and registration share 25 attempts per 15 minutes per IP. General limit is 300 requests per minute per IP. Catalogue sort accepts new, low, high or name. Page starts at 1, default size 12, maximum 60.

## Authenticated basket and purchases
Method and path | Body | data
---|---|---
GET /cart | none | basket
POST /cart/items | productId, quantity | basket after increment
PATCH /cart/items/:productId | quantity | basket after replacement
DELETE /cart/items/:productId | none | remaining basket
DELETE /cart | none | empty basket
POST /orders | example below | receipt or original receipt for the same user/key
GET /orders/me | none | own receipts newest first
GET /orders/:id | none | own receipt or any receipt for staff
POST /orders/:id/cancel | none | cancelled own receipt

A basket includes quoteId, items, subtotal, deliveryFee and totalAmount. Each line has productId, productName, image, stock, quantity and unitPrice. Quantity must be an integer from 1 through 99 within available inventory. Maximum 100 distinct products. Receipts preserve line snapshots without stock and add orderNumber, userId, shippingAddress, paymentMethod, paymentStatus, orderStatus, statusHistory, idempotencyKey and timestamps.

Example checkout body, using fictional contact details

```json
{
  "idempotencyKey": "aac957bc-4856-4f74-84c9-fdd854174480",
  "paymentMethod": "COD",
  "shippingAddress": {
    "name": "Demo Shopper",
    "phone": "0000000000",
    "address": "Demo Street 1",
    "city": "Pune",
    "state": "Maharashtra",
    "postalCode": "411001"
  }
}
```

The browser submits the basket quoteId with checkout. The service returns 409 if the products, quantities, names or prices have changed. Legacy API calls without quoteId use current server prices. The client refreshes the summary on conflict.

Generate a fresh UUID per checkout and reuse it for retries. Phone requires ten digits, PIN six digits with a nonzero first digit, address 5–300 characters. COD starts Unpaid and becomes Paid on delivery or Void on cancellation.

## Administrator
Method and path | Body or query | data
---|---|---
GET /admin/products | catalogue filters | paginated products including hidden
GET /admin/categories | none | all categories
POST /products | product fields | product
PATCH /products/:id | partial product | updated product
DELETE /products/:id | none | inactive product
POST /categories | category fields | category
PATCH /categories/:id | partial category | updated category
DELETE /categories/:id | none | inactive category
GET /admin/orders | none | all receipts newest first
PATCH /admin/orders/:id/status | status | updated receipt
GET /admin/dashboard | none | products, customers, orders, low, revenue, recent

Both record types accept name, description (1–2000 characters) and optional isActive. Slugs derive from names. Products also require sku, categoryId, images (1–8 local /images/ paths ending in webp, jpg or png), price (1–1,000,000,000), stock (0–1,000,000) and specifications (1–2000 characters). Optional discountPrice is null or a positive price below regular price. Set isActive true to restore. PATCH requires at least one editable field. The admin editor submits expectedVersion from the retrieved __v value. A stale edit returns 409.

Pending → Confirmed → Processing → Shipped → Delivered. Only Pending and Confirmed can move to Cancelled. Metrics count all products and orders, customer accounts only, active products at five or fewer units, delivered revenue and the five newest receipts.
