# Bounded local load
L01 registered one real browser account and created 40 meetings over the API. Each stage ran two parallel batches of authenticated GET /api/v1/meetings/me calls in that account, consuming and checking every returned array. Concurrency is simultaneous requests, not distinct authenticated accounts or media senders. All 182 requests returned the 40 expected items. MongoDB counts before and after were both 40. Error rate 0%.

|Concurrency|Requests|Before p95 ms|Final mean ms|Median|p95|p99|Final req/s|Process CPU ms|RSS delta MiB|
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|1|2|11.3|9|7.5|11.4|11.4|105|47|0|
|5|10|32.2|28|27.3|29.2|29.2|171|46|1|
|10|20|68.1|55|56.5|58.2|58.4|163|188|13|
|25|50|144|113|113.5|119.9|120.7|204|343|9|
|50|100|249.5|202|193.4|224.4|226.2|232|563|39|

Rates and process metrics are rounded. The Node worker also hosts Express and drives Playwright. CPU and RSS measurements therefore include runner work and exclude browser and MongoDB processes. Quantiles use nearest rank. Two samples in the first batch have little predictive value.

At concurrency 50, initial throughput was 224 req/s. Intermediate runs had p95 436.9 and 427.4 ms before the history read optimization. The first overlapped other work. The final sample was faster than both. Large run-to-run variation prevents attributing the difference solely to the code. See logs/load-before.jsonl, regression.jsonl, quiet.jsonl and final.jsonl. No production capacity or four-person media scaling inference follows.
