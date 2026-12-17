# Verification · 14 December 2026
Windows, Node 24.19.0, npm 12.1.0, Vitest 4 and a temporary MongoDB 8.0.12 replica set. Tests use a separate database and no production connection string.

Suite | Result | Evidence
---|---|---
React Testing Library and validation | 2 passed | Counter bounds, INR sale amount, phone and PIN
Supertest and Mongoose | 5 passed | Registration, login, logout, duplicate email, invalid password, role injection, missing session, CSRF header, staff restrictions, product CRUD, search, price filtering, pagination, cart persistence, invalid quantities, stock, server pricing, duplicate requests, ownership, invalid transitions, concurrent cancellation, last-unit race, delivery revenue and repeatable seed with local image checks
ESLint | Passed | npm run lint
Vite | Passed | npm run build produced client/dist with harmless Zod comment warnings
Dependency audit | 0 reported | npm audit after MongoDB driver upgrade

Browser smoke check on localhost verified registration, cart, COD checkout, confirmation, cancellation and sign-out. The local QA record and cancelled order remain in .data only. Earlier runs exposed a JSX transform issue, MongoDB cache permissions, nullable sale price, duplicate seed slug and a navigation effect returning an invalid cleanup value. These were corrected before completion.

Not covered by the browser run were admin forms, mobile device testing and hosted proxy behaviour. No load test, independent security audit or live deployment was performed.
