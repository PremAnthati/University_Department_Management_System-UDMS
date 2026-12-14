# UDMS security and deployment

UDMS serves the landing page at `/`, the administrator portal at `/admin`, and the student portal at `/student`. The public gateway also serves both APIs and the student WebSocket. The module servers listen on loopback.

## Deployment

Use Node.js 22 or later and install the lockfile dependencies in `backend`, `backend/admin-module`, `backend/student-module`, and the three frontend package directories. Copy `.env.example` to `.env` to override local defaults. Run `./start-all.sh` for a local build and startup, or run `npm --prefix backend start` to serve existing builds.

The [Render Blueprint](render.yaml) configures one Docker web service and a `/health` readiness check. Readiness requires all three frontend builds and both database-connected APIs. Set `MONGO_URI` in Render to the intended MongoDB database. Render's public URL supplies the default allowed HTTPS origin. Set `APP_ORIGINS` to a comma-separated list of approved HTTPS origins when using a custom domain. The gateway accepts a single trusted proxy hop when `TRUST_PROXY=true`. [Render Blueprint reference](https://render.com/docs/blueprint-spec)

For a new database, set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` in Render's secret settings for startup. The password requires at least 16 characters and at most 72 bytes. Startup creates an initial administrator only if the administrator collection is empty. Remove the two bootstrap settings after the account is created. The app image excludes local data exports and environment files.

## Controls

- The gateway limits both HTTP APIs together to 120 requests per client address per 15 minutes. Each API also has a 120-request limit. Each portal permits 10 login attempts per address per 15 minutes. Public student registration permits 5 attempts per hour, and password changes permit 10 attempts per 15 minutes. Student Socket.IO permits 30 connection attempts per address per 15 minutes.
- Rate counters are in memory and reset when a process restarts. Additional Render instances would need a shared rate-limit store for one consistent quota.
- Public endpoints serve the portal shells, account sign-in and student registration, and active registration catalogs. The admin API restricts management routes to authorized administrator sessions. Student requests derive record ownership from the authenticated account.
- Admin and student sessions use separate HttpOnly, SameSite=Lax cookies. Production cookies also use Secure and the `__Host-` prefix. MongoDB stores hashed session identifiers with an eight-hour absolute expiry. Existing bearer sessions require a fresh sign-in.
- APIs recheck the account and session on each protected request. Logout revokes the current session, password changes invalidate existing sessions for that account, and student rejection invalidates sessions even after reapproval. Student sockets revalidate sessions every 15 seconds and disconnect when the session expires.
- Helmet supplies security headers. CORS enforces the configured origin allowlist, and APIs return `Cache-Control: no-store`.

## Verification

With all three frontend builds present and `mongod` on the path, run `npm --prefix backend test`. The suite starts an isolated temporary MongoDB instance and the full application. It covers portal availability, public and protected routes, cross-role access, record ownership, WebSocket authentication, session persistence and revocation, expiry, and HTTP throttling.
