# Troubleshooting
| Symptom | Recovery |
|---|---|
| Missing configuration | Run npm run setup from the root. Existing server/.env is preserved. Check its values locally. |
| Port busy or invalid origin | Open http://localhost:5194 exactly. Keep ORIGIN consistent with the browser address. If changing ports update Vite proxy and server settings together. |
| mongod cannot start | Provide MONGO_URI for development or a permitted mongod binary via MONGOMS_SYSTEM_BINARY. Tests use an isolated database and need the binary. Check disk capacity and that only one dev process owns .private/db. |
| Authentication loops | Sign in again, check cookies, HTTPS, proxy headers, clock and the eight-hour session timeout. |
| Room full, locked or duplicate tab | Close the original tab, wait for heartbeat cleanup or request host unlock. Removed accounts and ended rooms cannot rejoin. |
| Camera or mic error | Check secure context, browser permissions, OS privacy settings and competing apps. Enable again or join receive-only. |
| Connected but silent | Confirm remote mic, browser autoplay permission, selected OS output and device mute. Use headphones. |
| ICE failure or reconnecting | Inspect WebSocket upgrades, TURN ports and selected pair. Rejoin if automatic ICE restart fails. |
| Share unavailable | Use a supported desktop browser, allow capture, close other sharing sessions and retry within the reservation window. |
| Upload denied | Check active seat, filename, MIME, signature, quota and reverse proxy limit. Files expire and require the original encryption key. |
| Drawing conflict | Reopen Board for its latest revision. Retry after a clear. Export and ask the host to clear at 400 objects. |
| Chrome missing | Install Chrome locally or install Playwright Chromium and use CI=true for the browser suite. |
