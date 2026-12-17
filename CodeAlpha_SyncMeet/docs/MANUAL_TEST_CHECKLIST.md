# Manual checks still pending
Record date, browser, OS, network, observed result and sanitized evidence per run. All boxes are intentionally unchecked.

- [ ] Two independent browser profiles and two real devices sign in, create and follow a copied invitation. Test headphones and two-way speech and motion.
- [ ] Deny camera only, mic only and both. Verify remaining media, receive-only access and permission retry. Switch hardware mid-call.
- [ ] With three and four accounts verify every pair. Attempt a fifth join and a duplicate tab.
- [ ] Use two different networks behind NAT. Inspect the selected ICE pair, then force relay-only with real coturn and verify relay and inbound bytes on both sides. Disable relay temporarily and confirm useful recovery.
- [ ] Share an actual window with changing text. Join during presentation. Refuse a second presenter. Stop via browser UI and app, repeat with camera disabled. Cancel permission and retry.
- [ ] Interrupt Wi-Fi, restore, check fresh peers and synchronized history. Reload the host while locked. Test full room reconnect rejection.
- [ ] Exchange sample files of each allowed format, compare hashes and verify expiry after restart. Test an unauthorized session and private object storage if configured.
- [ ] Draw simultaneously on desktop and mobile. Place text, erase, export, reload, then clear with an in-flight stroke.
- [ ] Lock, remove, end and attempt re-entry. Verify camera, mic and display indicators turn off and peers close even during presentation.
- [ ] Restart services, verify history and retained attachments, inspect HTTPS/WSS, Secure cookies and database/storage encryption. Test backups and key restoration.
