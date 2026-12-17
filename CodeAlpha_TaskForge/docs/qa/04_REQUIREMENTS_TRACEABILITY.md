# Traceability

The original assignment requires authentication, group projects, boards, cards, assignment, task discussions and backend persistence. Live updates and notifications are bonuses. Each mandatory row has a browser workflow and complementary server verification. See [case ledger](07_E2E_TEST_CASES.md) for exact results.

|Requirement|Main browser evidence|Independent evidence|Scope|
|---|---|---|---|
|FR-001|journey-001–004, 017, faults-006, 016–017|API session matrix and Vitest logout|Mandatory|
|FR-002|journey-005, 022|Stored membership, default columns, cascade|Mandatory|
|FR-003|journey-006–008, 020–021|API expiry, duplicate, role and replay cases|Mandatory|
|FR-004|journey-009, 019|Stored board name, column position and protected deletion|Mandatory|
|FR-005|journey-010–012, 018|Persisted identity, labels, due date and content|Mandatory|
|FR-006|journey-014 and npm run smoke|Parallel task writes, rollback, reorder persistence|Mandatory board lifecycle|
|FR-007|journey-013, 018|Author-only mutation and child cleanup|Mandatory|
|FR-008|journey-012 and faults-013–014|Live private event and read mutation|Bonus|
|FR-009|journey-010–014, 018, 020 and faults-010|Socket integration, join checks, reconnection and revocation|Bonus|
|FR-010|journey-016|Persisted semantic states, renamed completed column and dashboard payload|Supporting|
|FR-011|controls activity pagination|One new log on the winning concurrent edit|Supporting|
|FR-012|journey-015, faults-012 and load search|Filtered result IDs and project scope|Supporting|
|UX-01 and UX-02|views, faults, controls and compat groups|axe diagnostics, widths, failed requests, browser exceptions|Supporting|

Exclusions and residual risks are listed in the [release decision](18_FINAL_QA_REPORT.md).
