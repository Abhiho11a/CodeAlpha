# Local browser and API performance
Measurements use Chrome on Windows with a compiled SPA on loopback. S01 collected PerformanceObserver entries on a signed-in home navigation after setup. These are single warm samples with no network or CPU throttling. Results are in qa-artifacts/logs/{survey,regression,quiet,final}.jsonl.

|Sample|FCP ms|Observed LCP ms|CLS|Observed long-task excess ms|Heap bytes|
|---|---:|---:|---:|---:|---:|
|Before fixes|44|80|0|0|9341231|
|Regression|64|96|0|0|9588273|
|Isolated repeat|72|88|0|0|9781873|
|Final|48|80|0|0|9334576|

The observer sums durations above 50 ms during its observation interval. This is not a Lighthouse Total Blocking Time measurement. Lighthouse was unavailable. No Lighthouse score, field Core Web Vitals, sustained memory trend or precise interaction latency is claimed.

Vite's main JS increased from 467.02 to 469.29 kB (149.57 to 150.31 kB gzip). CSS remained 12.38 kB. Standalone countDocuments for 40 records took 2.75 ms before and 1.53 ms in the final run. See 15 for full authenticated HTTP results.

The history controller previously performed a user lookup even when every host was the current authenticated user. It now skips empty histories, reuses the authenticated name, deduplicates other host IDs and reads names concurrently with counts. C01 checks guest history. SM-03 reduced a double-click from two requests to one. History still returns a complete list, with only the dashboard slicing to five. Evaluate pagination and profiling before large-scale use.
