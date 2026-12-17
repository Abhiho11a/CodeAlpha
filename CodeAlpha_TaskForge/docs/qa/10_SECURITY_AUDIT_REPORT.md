# Defensive verification scope

The Daybreak access check returned denied and an ineligible workspace. The checkout has no configured Git remote. No remote findings were fetched and no source was uploaded. This is a local review of expected application controls.

|Control|Evidence and boundary|
|---|---|
|Sessions|Generated signing material, separate accounts, secure HttpOnly SameSite=Lax cookie, persisted password hash, expiry via a disposable expired session fixture, logout, refresh and second-tab recovery|
|Permissions|Ordinary project roles, invitation account matching and replay, member and owner operations, author restrictions, unrelated project denial and room eviction in the existing and expanded suites|
|HTTP|JSON parse failures, body limit, origin configuration for the allowed client, missing required write header, CSP and nosniff presence, authentication request budget with invalid empty forms|
|Input handling|Typed validation, long Unicode strings and literal markup rendered as text. Empty edit requests now roll back. No executable content required|
|Secret hygiene|Generated test values are kept out of committed files. API checks reject passwordHash, tokenHash, unexpected module paths and the run's signing value. Browser assets checked for run-specific canaries and MongoDB URI prefixes. git check-ignore covered local credentials, database, build output and raw evidence|
|Fixture containment|Runner creates its own replica set. The seed CLI now requires a loopback development database in addition to its production-mode refusal|

Active exploit testing, credential attacks, token abuse, offensive probing, private secret searches, dependency vulnerability discovery and third-party testing were excluded. No claim of penetration testing or comprehensive security clearance is made. File upload checks do not apply. This product uses invitation links and has no identity provider, email verification or password recovery. Public TLS, proxy trust and production secret rotation remain environment checks.
