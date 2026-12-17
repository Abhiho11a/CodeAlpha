# SyncMeet case ledger · final run

One row per runner case and browser project or outstanding acceptance scenario. All automated fixtures use synthetic data. Setup, isolation and repeat commands are in [06](06_TEST_PLAN.md). Module and requirement mappings appear in [04](04_REQUIREMENTS_TRACEABILITY.md) and [18](18_FINAL_QA_REPORT.md). Times are rounded milliseconds including fixture overhead where reported. A dash indicates no execution.

Evidence under qa-artifacts uses V for reports/final-vitest.json, E for logs/final-e2e.log and P for reports/final.json with logs/final.jsonl. Match by ID or by order within integration.test.js for I01–08. E times are approximate. See [05](05_BUG_REGISTER.md) for baseline steps and evidence.

|ID|Requirement · setup and actions|Expected|Observed|Status|Evidence · ms|
|---|---|---|---|---|---|
|A01|Account · register case variants concurrently and update avatar|One hashed identity|200/409, one normalized user and updated avatar|PASS|V 827|
|A02|Session · check account, headers and invalid meeting values|Controlled errors and no writes|Session and header checks held, zero meetings|PASS|V 800|
|A03|Access · request protected routes without login and check ID validation|Require account and reject invalid IDs|19 guarded handlers and ID checks passed|PASS|V 147|
|A04|History · create, preflight, join and end|API matches stored state|Capacity four, host and count matched|PASS|V 203|
|A05|Limits · submit empty forms with test limit|Throttle excess submissions|429 observed|PASS|V 24|
|A06|Creation · race same UUID, then change title or UUID|Reuse identical intent only|201/200, conflict 409, independent creation allowed|PASS|V 316|
|I01|Account · register and check credentials|Only valid login succeeds|Credential assertions held|PASS|V 1111|
|I02|Admission · connect five users concurrently|Four seats|Fifth admission excluded|PASS|V 715|
|I03|Signalling · exchange offer, answer and ICE in separate rooms|Targeted delivery|Only intended receiver received events|PASS|V 30|
|I04|Chat · resend message and read history|Single authorized entry|One entry with access checks|PASS|V 27|
|I05|Files · upload, retrieve, check stored bytes and invalid formats|Encrypted storage and validated download|Round trip matched, invalid files refused|PASS|V 95|
|I06|Board · replay changes, clear, restore and check epoch|Ordered snapshot|Duplicates suppressed and old edits refused|PASS|V 47|
|I07|Moderation · lock, remove, reconnect, disconnect and end|Membership follows host decisions|Snapshot and end checks passed|PASS|V 141|
|I08|Integrity · run existing origin and file integrity assertions|Refuse invalid operations|Both rejected|PASS|V 5|
|D01|Deployment · use production mode with simulated proxy|Enforce HTTPS and secure cookie|Plain HTTP rejected and cookie policy matched|PASS|V 2160|
|R01|Recovery · persist account and meeting, flush and restart both services|Session and room survive|Same identity and meeting recovered|PASS|V 5027|
|U01|Home · render signed-in landing|Working create and join links|Both destinations matched|PASS|V 402|
|E01|Layout · open landing at two widths|Fit viewport|Desktop and phone fit|PASS|E 1900|
|E02|Meeting · join four peers, toggle tracks, present, collaborate, rejoin and end|Remote tracks and shared state|Three remote pairs per peer and lifecycle passed|PASS|E 8800|
|R02|Media · deny both devices and enter|Warning and receive-only access|Alert, one attendee and successful leave|PASS|P 1801|
|R03|Recovery · interrupt history and work.txt upload, restore and retry|Feedback without partial upload|Empty state recovered, zero failed writes, retry and delete passed|PASS|P 2019|
|L01|History · seed 40 rooms and issue 182 reads|Stable complete lists|40 items every time, 40 stored|PASS|P 2460|
|C01 Chrome|Compatibility · register two users, edit profile, chat, download and revisit history|Shared content and saved history|Guest saw host and count, workflow passed|PASS|P 8112|
|C01 Firefox|Repeat C01 on Firefox|Same result|Launch failed before navigation|BLOCKED|P 4|
|C01 WebKit|Repeat C01 on WebKit|Same result|Launch failed before navigation|BLOCKED|P 5|
|M01|Media · present to late joiner, restore, reconnect, draw, share four file types and moderate|Transport, rendered changes and stored data agree|Inbound bytes advanced, board revisions and hashes matched, membership persisted|PASS|P 13158|
|SM-01|Session · intercept logout with 500 then retry|Warn and allow retry|Retry succeeded|PASS|P 1741|
|SM-02|Session · sign out in sibling tab|Clear cached history|Second tab left private view|PASS|P 2601|
|SM-03|Creation · double-click while delayed|Single creation|One request and record|PASS|P 1826|
|SM-04|Session · interrupt account lookup|Stay on requested path with retry|Recovered without login redirect|PASS|P 1607|
|SM-05|Board · fail initial read and retry|Recover canvas|Snapshot retry succeeded|PASS|P 1863|
|SM-06|Creation · submit []|400 without write|400 and zero records|PASS|P 1387|
|SM-07|Files · open fresh panel|Explicit empty state|Feedback visible|PASS|P 1834|
|SM-08|Profile · submit spaces|Specific name feedback|Name validation visible|PASS|P 1035|
|S01|Layout · navigate 11 views, resize, tab and run selected axe checks|Meaningful views, no overflow or selected violations|77 layouts fit, selected checks passed|PASS|P 5043|
|X01|Physical devices · join from phone and laptop, speak, switch inputs, share a window, stop from browser, draw by touch|Remote speech, video, camera restoration and touch strokes|Physical setup unavailable|BLOCKED|—|
|X02|Relay · join across separate networks using staging TURN and inspect selected pair|Relay with advancing media|No staging relay supplied|BLOCKED|—|
|X03|Deployment · use staging HTTPS and WSS, verify encrypted volume and restore encrypted backup|Trusted connection and restored state|No staging access|BLOCKED|—|
|X04|Storage · upload and download on private staging bucket, check expiry and deletion|Matching bytes and correct lifecycle|No object storage fixture|BLOCKED|—|
|N01|Accessibility · complete a meeting using keyboard and screen reader|Focus and announcements support full task|Manual review pending|NOT RUN|—|
|N02|Reliability · run sustained isolated meetings and repeat abrupt restart with acknowledged records|Stable resource use and documented durability|No controlled series, see 09 for earlier 401|NOT RUN|—|
