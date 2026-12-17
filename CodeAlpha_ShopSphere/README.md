# ShopSphere
**Discover. Shop. Simplified.**

CodeAlpha Full Stack Development Internship · Task 1 · Simple E-commerce Store  
Suggested repository name **CodeAlpha_ShopSphere**

React, Vite, Tailwind, React Router, Query, Hook Form and Zod power the store. Express, Mongoose and MongoDB handle identity, inventory and orders.

## Run locally

Use Node 24.12+ and npm from the repository root. Reserve ports 27017, 4000 and 5186. Internet access is needed for npm and the first MongoDB download. Allow at least 2 GB free space.

```sh
npm ci
npm run dev
```

Open [ShopSphere](http://localhost:5186). Use localhost consistently for origin validation. On Windows use npm.cmd if PowerShell blocks npm.ps1. Ctrl+C stops the stack. The local replica set writes to ignored .data and seeds 35 demo products across seven categories. Sign up with a test account. Without a configured secret, restart requires signing in again. Carts survive sign-out.

## Configure an administrator
Copy server/.env.example to server/.env. Set ADMIN_EMAIL to an unused email and ADMIN_PASSWORD to a long random password of 8–72 bytes. Restart npm run dev. Sign in and select Admin. Remove the two bootstrap values after creation. Repeat seeding never promotes customers or rotates passwords.

Leave MONGODB_URI blank for managed local development. With an external replica set, use a disposable database name ending in _demo, _test or _dev for demo inventory. Set the URI, use npm run seed explicitly for demo products, and run npm run dev. For an admin alone use npm run seed -- --admin-only with the external URI and both bootstrap variables. Never seed demo inventory into a live store.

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
