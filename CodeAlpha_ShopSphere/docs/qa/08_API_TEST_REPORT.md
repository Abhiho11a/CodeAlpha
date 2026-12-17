# Endpoint verification
All 29 registered method and path pairs have a successful real response. Status sets below combine logs/final-api.jsonl, logs/final.jsonl and explicit Supertest assertions in server/tests/qa.test.js. The corresponding data and ownership assertions are in 07. Prefix /api/v1. Expected 4xx results are successful negative tests.

Route | Observed status | Module verification
---|---|---
DELETE /cart | 200, 401 | A03–05 A07 E01 E03
DELETE /cart/items/:id | 200, 401 | A03–05 A07 E01 E03
DELETE /categories/:id | 200, 401, 403 | A03–04 A06 A09 E01 E02
DELETE /products/:id | 200, 401, 403 | A03–04 A06 A09 E01 E02
GET /admin/categories | 200, 401, 403 | A03–04 A06 A09 E01 E02
GET /admin/dashboard | 200, 401, 403 | A03 E02 S04
GET /admin/orders | 200, 401, 403 | A03–05 S03–04 E01 E02
GET /admin/products | 200, 401, 403 | A03–04 A06 A09 E01 E02
GET /auth/me | 200, 401 | A01–03 A08 E01
GET /cart | 200, 401 | A03–05 A07 E01 E03
GET /categories | 200 | A03–04 A06 A09 E01 E02
GET /health | 200, 503 | A05 E10
GET /orders/:id | 200, 400, 401, 404 | A03–05 S03–04 E01 E02
GET /orders/me | 200, 401 | A03–05 S03–04 E01 E02
GET /products | 200, 400 | A03–04 A06 A09 E01 E02
GET /products/:id | 200, 400, 404 | A03–04 A06 A09 E01 E02
PATCH /admin/orders/:id/status | 200, 401, 403, 409 | A03–05 S03–04 E01 E02
PATCH /auth/me | 200, 400, 401 | A01–03 A08 E01
PATCH /cart/items/:id | 200, 401 | A03–05 A07 E01 E03
PATCH /categories/:id | 200, 400, 401, 403 | A03–04 A06 A09 E01 E02
PATCH /products/:id | 200, 400, 401, 403, 404, 409 | A03–04 A06 A09 E01 E02
POST /auth/login | 200, 400, 401, 429 | A01–03 A08 E01
POST /auth/logout | 200, 401, 403 | A01–03 A08 E01
POST /auth/register | 201, 400, 409 | A01–03 A08 E01
POST /cart/items | 200, 400, 401, 409 | A03–05 A07 E01 E03
POST /categories | 201, 400, 401, 403, 409 | A03–04 A06 A09 E01 E02
POST /orders | 201, 400, 401, 403, 409, 413 | A03–05 S03–04 E01 E02
POST /orders/:id/cancel | 200, 401, 404, 409 | A03–05 S03–04 E01 E02
POST /products | 201, 400, 401, 403 | A03–04 A06 A09 E01 E02

Response bodies were checked for data or a text error on the instrumented API calls. A05 observed 503 while disconnected. Other deliberate failures included 413 and 429. The contract does not normally return 204 or 422. No internal 500 was induced. Coverage is per operation with representative inputs, not an exhaustive Cartesian product of invalid fields and roles. No public API traffic was used.
