# CodeAlpha acceptance evidence
Each row identifies a behavioural assertion, including the backend path exercised by the browser. E01 is the same workflow on each engine. See 07 and 12 for results by engine.

Task 1 requirement | Feature | Browser proof | Independent check
---|---|---|---
Product listings | F03 | E01 navigates pages, filters, sorts and searches for Puma | A04 hides inactive categories
Product details | F04 | E01 checks second image and E10 refreshes a nested URL | A04 checks product visibility
Cart | F05 | E01 checks two lines, removal, quantity, ₹15,998 and re-login | A05 and A07 check persistence and racing updates
Order processing | F06 F07 | E01 places COD and cancels. E02 delivers via manager. E08 loses a response and retries | S03 S04 A05 A09 verify replay, last unit and snapshots
Registration and login | F01 F02 | E01 signs up, edits, logs out and signs back in | A01 A02 A08 verify hashes, uniqueness, expiry and revocation
Express backend | F01–F10 | E10 proxies a live Express request. Other E tests use a same-origin Express host | A03 and 08 check route guards
Database for users, products and orders | F01 F03 F06 | E01 checks user, stock, receipt, empty basket and restoration through Mongoose | A05 reconnects. Separate restart run checks 1,000 products

The portfolio requirements FR-001 through FR-007 map respectively to F01–02, F03, F04, F05, F06, F06–07 and F08–09. WebKit coverage is distinct from task acceptance.
