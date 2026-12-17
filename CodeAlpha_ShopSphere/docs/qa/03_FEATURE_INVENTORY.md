# Feature inventory
Paths omit /api/v1. P0 covers mandatory and financial flows, P1 covers staff and account operations, P2 covers supporting experiences and P3 covers presentation. See 07 for engine-level outcomes and 08 for HTTP evidence.

ID | Priority | User and page | Service and persistence | Expected behaviour | Tests
---|---|---|---|---|---
F01 | P0 | Visitor /register /login | auth/register, login, me → User | One normalized customer, hashed password, session on reload | A01–03 E01 E09
F02 | P1 | Signed in /profile | auth/me, logout → User | Save name, phone and address, revoke sessions and synchronize tabs | A01 A08 E01 E06
F03 | P0 | Everyone / /shop | products, categories → Product Category | Search, filter, sort and page only active inventory | E01 E02 A04
F04 | P0 | Everyone /products/:id | products/:id, products → Product | Gallery, details, price, related items and stock bounds | E01 E09 E10
F05 | P0 | Customer /cart | cart, cart/items → Cart Product | Add, merge, change, remove and clear. Persist server totals | E01 E03 A05 A07 A09
F06 | P0 | Customer /checkout /confirmation/:id | orders → User Cart Product Order | Validate address, free COD, snapshot and charge current reviewed basket once | E01 E05 E08 A05
F07 | P0 | Owner /orders /orders/:id | orders/me, orders/:id, cancel → Order Product | Private history, eligible cancellation, one stock return | E01 E02 A05
F08 | P1 | Staff /admin/products /admin/categories | admin/products, admin/categories, products, categories → Product Category | Create, edit, hide, restore and reject stale stock writes | E02 E07 A04 A06 A09
F09 | P1 | Staff /admin/orders /admin | admin/orders, status, dashboard → Order Product User | Enforce lifecycle and display live metrics including delivered revenue | E02 A03 A05
F10 | P2 | All routes | health and frontend router | Direct links, error recovery, responsive forms and keyboard navigation | E03 E04 E10
F11 | P3 | Public cards and receipt rows | Static photos and fallback | Readable prices, graceful missing images | E04 U03
F12 | P1 | Operator | seed, health, MongoDB and deployment | Repeatable demo data, independent startup, indexes and persistence | S05 A05 performance run

All listed features have passing coverage in Chromium or the API and component suite. Firefox passed E01. WebKit E01 is blocked before navigation. See 07 for per-case execution status.
