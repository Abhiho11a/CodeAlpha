# Test environment
Windows, Node 24.19, npm 12.1, local Chrome and Playwright engines. Development uses Vite 5194 with Node 4094. Ports 5194, 4094 and the normal E2E port 4180 had no responding health endpoint on initial check. The browser tests run the compiled frontend and actual Express and Socket.IO backend. No production database, external relay, object store or paid API is required.

The extended fixture binds port zero on loopback, checks the resulting health response, creates a unique MongoDB instance and database, verifies its name before workflows, and scopes cleanup to its generated temporary directory and owned instance. Tests read through the connected MongoDB driver. Registration and writes use the real application. Generated keys override local configuration. Use MONGOMS_SYSTEM_BINARY for an approved local mongod executable if automatic download is unavailable.

Logs, screenshots, HTML reports and failure-only traces are private working artifacts under qa-artifacts. Do not distribute traces or raw runner reports because they may include test cookies. No browser storage state is saved.
