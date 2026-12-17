# Persistence
```mermaid
erDiagram
 USER ||--o| CART : owns
 USER ||--o{ ORDER : places
 CATEGORY ||--o{ PRODUCT : groups
 PRODUCT ||--o{ CART_ITEM : references
 CART ||--o{ CART_ITEM : embeds
 ORDER ||--|{ SNAPSHOT : embeds
```
ObjectId references, automatic timestamps and integer paise. Unique email, cart user, category slug, product SKU and slug, order number and compound order user/key prevent collisions. Category and text indexes support discovery. Receipts embed shipping, prices, names, images and history. Soft deletion preserves references. See server/src/models for field definitions.
