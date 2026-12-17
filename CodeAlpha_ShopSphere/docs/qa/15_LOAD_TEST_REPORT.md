# Bounded local load
Two waves per concurrency level. Mixed catalogue, search and pagination reads against 1,000 products. No public traffic. Each response was checked for a 200 and expected list length. Timings include JSON parsing. See qa-artifacts/reports/final-perf.json.

Concurrent | Requests | Mean ms | Median | P95 | P99 | Requests/s | Errors | Node RSS MB | Node CPU ms
---:|---:|---:|---:|---:|---:|---:|---:|---:|---:
1 | 2 | 17.85 | 15.58 | 20.12 | 20.12 | 55.8 | 0 | 159 | 0
5 | 10 | 20.95 | 15.39 | 27.94 | 27.94 | 227.1 | 0 | 162 | 47
10 | 20 | 28.58 | 28.95 | 32.73 | 32.95 | 308.1 | 0 | 164 | 63
25 | 50 | 54.66 | 55.26 | 62.64 | 66.13 | 384.7 | 0 | 170 | 187
50 | 100 | 105.72 | 107.28 | 123.38 | 126.62 | 400 | 0 | 176 | 312

182 requests, zero failures. Peak 27 checked-out connections with none held at the end. The 50-user baseline had a 230.65 ms p95. Final database checks found 1,000 products, no negative inventory and zero orders. These are short reads, not sustained checkout throughput. CPU and RSS include the local load driver in the same process as Express, excluding mongod. Tiny samples make percentiles especially sensitive to outliers.
