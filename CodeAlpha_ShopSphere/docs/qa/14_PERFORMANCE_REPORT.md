# Measured performance
Windows loopback, same 1,000-product fixture, 10 sequential requests per route, Node fetch including JSON decode. Times in milliseconds. Compare qa-artifacts/reports/before-perf.json and final-perf.json.

Request | Before mean | Final mean | Final median | Final p95
---|---:|---:|---:|---:
Catalogue | 30.35 | 15.73 | 14.55 | 29.17
Search and sort | 28.31 | 14.76 | 13.78 | 23.49
Page 50 | 24.66 | 15.30 | 15.58 | 16.74
Dashboard | 42.37 | 20.74 | 17.77 | 34.48
Health | 14.13 | 13.07 | 15.22 | 15.98

Catalogue sorting now occurs on the paged branch of the aggregation instead of sorting the count input. Cart writes use returned data instead of refetching every query. The category query examined and returned 970 records in 2 ms in the final run. The earlier run took 3 ms. The dashboard also improved without meaningful changes to its aggregation, so host variation matters. These samples cannot isolate causality.

Vite JS grew from 444.60 to 445.61 kB, gzip 140.36 to 140.71 kB. Initial Chromium navigation observed load 118 ms and first contentful paint 228 ms. Final observed 136 ms and 280 ms. Both saw 13 resource entries and 526620 image transfer bytes. This single sample was slower and the Chromium version changed. No browser speedup is claimed. Lighthouse was unavailable. No Lighthouse score, LCP, CLS, TBT, heap leak or field responsiveness result. Large order lists and substring search remain scaling concerns.
