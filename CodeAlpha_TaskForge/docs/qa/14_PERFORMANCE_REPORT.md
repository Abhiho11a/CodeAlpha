# Local interaction sample

A seeded 236-task database was used in the local production server. The overview workflow loaded a project with 212 tasks and filtered to Schedule 199. Browser timing is sampled when the search result becomes unique. Timing and CLS may change later.

|Sample|FCP ms|LCP ms|CLS|Filter ms|API requests observed|
|---|---|---|---|---|---|
|Baseline|196|844|0.0702|56|7|
|Regression|304|1136|0.0702|58|6|

The client omits redundant current-account invalidation on ordinary socket events, retaining the expiry path. Server reads now project column status only and load the project summary without building the full board and invitation payload. Membership joins use a map. Remaining repeated dashboard and inbox reads during room synchronization are intentional reconciliation work that could be reduced. Main JS grew from 487.14 kB to 487.65 kB, 153.66 kB gzip. Charts are a separate 358.04 kB chunk. No Lighthouse score, isolated database profiler, total blocking time or sustained memory trend was collected. Single-run changes cannot establish causality.
