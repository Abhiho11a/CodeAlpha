# Controlled read bursts

One loopback process, one synthetic signed-in account, parallel clients and three sequential GETs per client. Paths rotate across the personal dashboard, project analytics and project search. Every response is parsed, counts checked and final task volume verified at each stage. Timing values are milliseconds. Node CPU includes runner and server. RSS excludes MongoDB and the browser. Percentiles are nearest-rank estimates on small samples.

## Baseline

|Clients|Reads|Failed|req/s|Mean|P50|P95|P99|RSS MiB|CPU ms|
|---|---|---|---|---|---|---|---|---|---|
|1|3|0|17|59|59|74|74|175|172|
|5|15|0|40|123|113|161|161|199|625|
|10|30|0|43|228|214|291|299|247|812|
|25|75|0|46|515|492|704|764|269|1673|
|50|150|0|50|952|916|1278|1353|325|3202|

## Regression

|Clients|Reads|Failed|req/s|Mean|P50|P95|P99|RSS MiB|CPU ms|
|---|---|---|---|---|---|---|---|---|---|
|1|3|0|16|63|63|69|69|184|126|
|5|15|0|34|144|143|165|165|185|874|
|10|30|0|37|266|270|295|296|220|890|
|25|75|0|39|607|620|750|987|287|2189|
|50|150|0|38|1256|1246|1486|1567|350|4577|

Each sweep issued 273 requests. This is a short shared-account read workload, not evidence of production capacity or independent-user throughput. CPU contention and cache warmth vary between runs.
