# Acceptance map
ID | Behaviour | Implementation | Verification
---|---|---|---
001 | Identity and role | auth service and guards | API identity tests
002 | Browse and filter | catalogue service | API search and pagination
003 | Inspect and select | Details page | demo gallery and stock
004 | Persistent basket | cart service | API session and quantity checks
005 | Delivery and COD | Checkout page | demo and placement tests
006 | Atomic order lifecycle | orders service | API race, replay, ownership and cancellation
007 | Administration | Admin page and metrics | API permissions, CRUD and demo
