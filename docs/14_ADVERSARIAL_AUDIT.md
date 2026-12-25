# Adversarial live-API audit

Date: 25 Dec 2026. Command: `npm run test:adversarial` (`tests/adversarial/live-api.test.mjs`). The real server is launched on an ephemeral 127.0.0.1 port inside the test process, so the suite is reproducible without a separately managed server.

## Attack surface

Unauthenticated player endpoints (`/api/state`, `/api/spectator`, `/api/session`, `/api/answer`, `/api/hint`, `/api/heartbeat`, `/api/quit`, `/api/finale/ack`), static file serving, and operator endpoints (`/api/operator/*`). Trust boundaries: Host/Origin/CSRF, SQLite transaction, operator cookie, and filesystem.

## Findings

| # | Severity | Finding | Fix |
|---|----------|---------|-----|
| 1 | Medium | JSON literal `null` as the POST body threw `TypeError` in `/api/answer`, returning 500 (internal error) | Reject any non-object or array JSON body with 400 `INVALID_JSON` before routing; also reject missing/empty `Host` |

Everything else held under attack: 200+ hostile payloads (negative/out-of-range/string/NaN choices, SQL injection strings, prototype-pollution keys, bad session and key types) produced zero 5xx and no stack traces; malformed/oversized/deeply nested raw bodies were rejected; Host/Origin/CSRF and HTTP verb smuggling were blocked; path traversal and attempts to read `server.mjs`, `data/*.sqlite`, the operator password file and the AWS CSV were all 404; CSP is present on served HTML; 40 simultaneous identical-key answers committed exactly one contribution (all 40 returned the same idempotent receipt, version advanced once); 25 simultaneous distinct-key answers produced exactly one winner and 24 `410`s; 30 simultaneous session creations produced exactly one session id; old session ids and stolen idempotency keys were rejected; operator routes all returned 401 without auth, forged cookies failed, and 5 wrong passwords triggered rate limiting (429); a 200-request mixed concurrent load had zero 5xx.

## Residual threat boundary

Hashes in contribution certificates detect accidental corruption and chain tampering, not a malicious local machine administrator who holds the seed. The operator password is local by design. No remote admin, TLS or public deployment is part of the threat model.
