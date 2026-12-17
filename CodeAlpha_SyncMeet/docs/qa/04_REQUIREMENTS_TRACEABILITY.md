# Requirement evidence
The 07 case ledger defines the identifiers and durations. Evidence paths are relative to the repository. See 18 for the scope of release acceptance.

|Requirement|Automated proof|Local status|Outstanding acceptance|
|---|---|---|---|
|Authentication FR-001|A01–05, I01, SM-01/02/04/08, C01 Chrome|PASS|D01 checks simulated TLS termination. Run X03 on staging.|
|Multi-user media FR-004|M01 checks native offer/answer, ICE, inbound bytes, decoded frames, DTLS and SRTP. E02 requires all three remote track pairs on four pages.|PASS with test devices|X01 and X02 for hardware, NAT and relay|
|Screen presentation FR-006|M01 late join, restored camera and advancing frames. E02 camera disabled and new remote frames.|PASS with Chrome test display|X01 real source selection and system stop|
|File sharing FR-008|M01 TXT, PNG, JPEG and PDF, I05 ciphertext and denied download, C01 download, R03 aborted request and retry|PASS local disk|X04 object storage|
|Drawing and writing FR-009|M01 full UI, E02 re-entry, I06 concurrency and epochs, SM-05 recovery|PASS|X01 physical touch input|
|Data encryption ENC|M01 negotiated SRTP cipher and encrypted objects, I08 altered tag rejected, D01 secure cookie and TLS requirement|PASS local components|X03 TLS/WSS, encrypted DB volume and backup verification|
|Creation, admission and controls FR-002/003/005|SM-03/06, A04/06, I02, E02, R02|PASS|Hardware switching in X01|
|Chat, moderation, history FR-007/010/011|I04/07, C01 Chrome, M01, L01|PASS|Cross-engine C01 blocked locally|
|Navigation and responsiveness UI|S01, E01, U01|PASS sampled|Human accessibility review N01|

All six mandatory capabilities have implementation and local evidence. No application-level end-to-end encryption claim is supported. Missing external verification is tracked separately from missing features.
