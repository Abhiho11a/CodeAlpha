# ShopSphere · E-commerce storefront

**CodeAlpha Full Stack Development Internship · Task 1**

[Live application](https://codealpha-shopsphere.netlify.app/) · [API health](https://shopsphere-r3wf.onrender.com/api/v1/health) · [User guide](docs/USER_GUIDE.md) · [API reference](docs/API_REFERENCE.md) · [Site administration](#site-administration)

React, Vite, Tailwind, React Router, Query, Hook Form and Zod power the store. Express, Mongoose and MongoDB handle identity, inventory and orders.

## Get the project

Clone once. If you already have the repository, enter the project directory directly. Each project has its own npm scripts, lockfile and configuration.

```sh
git clone https://github.com/Abhiho11a/CodeAlpha.git
cd CodeAlpha/CodeAlpha_ShopSphere
```

## Run locally

Use Node 24.12+ and npm from this project directory. Reserve ports 27017, 4000 and 5186. Internet access is needed for npm and the first MongoDB download. Allow at least 2 GB free space.

```sh
npm ci
npm run dev
```

Open [ShopSphere](http://localhost:5186). Use localhost consistently for origin validation. On Windows use npm.cmd if PowerShell blocks npm.ps1. Ctrl+C stops the stack. The local replica set writes to ignored .data and seeds 35 demo products across seven categories. Sign up with a test account. Without a configured secret, restart requires signing in again. Carts survive sign-out.

## Configure a store administrator
Copy server/.env.example to server/.env. Set ADMIN_EMAIL to an unused email and ADMIN_PASSWORD to a long random password of 8–72 bytes. Restart npm run dev. Sign in and select Admin. Remove the two bootstrap values after creation. Repeat seeding never promotes customers or rotates passwords.

Leave MONGODB_URI blank for managed local development. With an external replica set, use a disposable database name ending in _demo, _test or _dev for demo inventory. Set the URI, use npm run seed explicitly for demo products, and run npm run dev. For an admin alone use npm run seed -- --admin-only with the external URI and both bootstrap variables. Never seed demo inventory into a live store.

## From catalogue to delivery

1. Browse **/shop** without signing in. Open **/products/:id** to inspect a product, then sign in to add it to your cart.
2. Sign out and back in to check that your basket follows your account. Review the current quote before entering the delivery address.
3. Use a fictional Indian address, a ten-digit phone number and a six-digit PIN for a local cash-on-delivery order. The PIN must start with a nonzero digit.
4. Open the order as a store administrator. Move it from Pending through Confirmed, Processing and Shipped to Delivered. Delivery marks payment as Paid. Cancelling a Pending or Confirmed order restores stock and voids payment.

### Checkout consistency

The React client sends a basket quote and a checkout identifier. Reuse the same UUID when retrying the same checkout. If the basket changes, review the refreshed totals before submitting again. The API represents prices in integer paise and wraps successful results in `data`. JSON writes require `X-Shop: 1` and the browser session cookie for protected operations.

Inventory and order writes run in MongoDB transactions. A standalone MongoDB server cannot support that workflow. Use the managed development replica set or a replica-set deployment. See [order services](server/src/services/orders.js) for the transition rules.

## Site administration

Open the [separate dashboard](https://codealpha-shopsphere.netlify.app/control/) with the operator username `admin` and this deployment's private password. Regular app accounts cannot open the management API.

Publish or unpublish products and categories, inspect orders and advance their status. The store administrator created by the seed script manages the catalogue in the shopping app. Its email and password are separate from the site administrator login.

Operators can search accounts, suspend or restore access, revoke sessions and pause registration. The activity view refreshes every 30 seconds on its first page while visible. It shows recorded API actions, actor IDs when available, outcomes and administrative changes. Events expire after 90 days. Earlier activity cannot be reconstructed from this log.

### Configure a new deployment

1. Generate a unique password in a password manager. Keep it within bcrypt's 72-byte limit.
2. Generate a bcrypt hash locally with bcryptjs using cost 12. Store the hash as `SITE_ADMIN_HASH` in the backend environment and redeploy. Keep plaintext and hashes out of Git and client build variables.
3. Confirm that sign-in works at **/control/** and that signing out blocks access. Admin sessions last one hour. Rotating the hash invalidates existing sessions.

The [controller](server/src/control.js) enforces session checks and the [site policy](server/src/control-policy.js) defines the available operations. The [dashboard](client/public/control/index.html) calls **/control-api/** on its own origin. For local admin development, add a development proxy for that prefix to port 4000 and use the configured browser origin. The default Vite proxy does not forward it.

## Deploy independently

| Component | Configuration |
| --- | --- |
| Netlify | Base directory `CodeAlpha_ShopSphere`, build `npm run build`, publish `client/dist` |
| Render | Same project root, Node 24, `npm ci --omit=dev`, then `npm start` |
| Database | Set `MONGODB_URI` to a dedicated MongoDB database |
| Authentication | Set a strong private `JWT_SECRET` and set `ORIGIN` to the exact frontend origin without a trailing slash |
| Health check | [GET /api/v1/health](https://shopsphere-r3wf.onrender.com/api/v1/health) on the backend |

Use the [monorepo Render configuration](../render.yaml) for the split deployment. Set TRUST_PROXY_HOPS to 1 behind the configured proxy. Check the **/control-api/** destination in [netlify.toml](netlify.toml) when moving services.

Netlify forwards /api/* to Render. Update that destination when changing backends. API_TARGET in client/.env.example controls only the Vite development proxy.

## Troubleshooting

If checkout returns 409, refresh the cart and check price and stock. If transactions fail locally, check port 27017 and verify that the database has an elected primary.

If writes fail with 403, compare the browser origin with `ORIGIN`, including scheme and port. For a 503 on the admin sign-in page, check that the running backend has SITE_ADMIN_HASH and inspect its health endpoint.

## Verification
```sh
npm run lint
npm test
npm run build
npm audit
```
The root lockfile covers both apps. The production bundle is client/dist. npm start runs the API alone. See [deployment](docs/DEPLOYMENT.md) for configuration.

## Portfolio materials
[Demo](docs/DEMO_SCRIPT.md) · [User guide](docs/USER_GUIDE.md) · [Requirements](docs/REQUIREMENTS.md) · [Traceability](docs/REQUIREMENTS_TRACEABILITY.md) · [Architecture](docs/HLD.md) · [Design](docs/LLD.md) · [Database](docs/DATABASE_DESIGN.md) · [API](docs/API_REFERENCE.md) · [Test report](docs/TEST_REPORT.md)

Demo descriptions and images come from [DummyJSON](https://dummyjson.com/products). Original URLs are recorded in server/scripts/products.json. Prices, stock and discounts are illustrative. Replace demo assets with licensed material before commercial use.

## Limits
India-only delivery fields, free delivery and COD. No live payment processing, email, password recovery or courier integration. Images are maintained in the local asset directory. Orders and categories use unpaginated lists. Search uses a case-insensitive name substring suitable for a modest catalogue. Profile editing covers the name, phone and default street address. Rate limits are per process. Logout invalidates every session for that user. See deployment and test notes before public use.

## Pre-submission QA
See the [16 December QA report](docs/qa/18_FINAL_QA_REPORT.md), [defect register](docs/qa/05_BUG_REGISTER.md) and [reproduction steps](docs/qa/06_TEST_PLAN.md). Run npm run build before npm run qa:e2e. Install the matching Playwright browsers first. Run npm run qa:perf for the isolated benchmark. Keep qa-artifacts private.
