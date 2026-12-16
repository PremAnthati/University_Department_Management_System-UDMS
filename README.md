# University Department Management System

UDMS is a web application for managing university department records and giving students access to their own academic information. It includes a landing page, an administrator portal, and a student portal. One gateway serves the browser apps, both APIs, and the student notification socket. The APIs share a MongoDB database.

## What you can do

| Area | Features |
| --- | --- |
| Administrator portal | Review student registrations, manage student and faculty records, maintain departments and courses, manage enrollment, record attendance, publish and finalize grades, send in-app notices, and manage reports, resources, and inventory. |
| Student portal | View your dashboard, enrolled courses, attendance, grades, results, fees, and notifications. Update permitted profile fields and change your password. |
| Student access requests | Use **Request student access** on the sign-in page to submit an application. An administrator can approve or decline it from **Students**. |
| Landing page | Open the administrator or student portal from one public URL. |

The fee screen displays records and payment status. Notification records are delivered in-app through the student API. The Socket.IO connection provides authenticated student rooms. Faculty records are managed in the administrator portal.

## Live demo and screenshots

[Open the deployed UDMS application](https://udms-4l1o.onrender.com/).

The screenshots show one complete workflow in a temporary database with sample records.

1. A student opens **Request student access** from the sign-in page and submits their details.
2. An administrator reviews the request in **Students → Pending Approvals** and approves or rejects it.
3. After approval, the administrator assigns a course through **Manage courses** and sends a notice to that student.
4. The student signs in and checks **My Courses** and **Notifications**.

| Student access request | Administrator approval |
| --- | --- |
| ![Student access request form with fields for university details](docs/demo/student-access-request.png) | ![Pending student application with Approve and Reject actions](docs/demo/admin-pending-approval.png) |

| Assigned course in the student portal | Targeted notice in the student portal |
| --- | --- |
| ![My Courses showing Applied Computing for the approved student](docs/demo/student-courses.png) | ![Notifications showing the welcome message sent to the approved student](docs/demo/student-notifications.png) |

## Quick start

**Requirements** — Node.js 22 or later, npm, Bash, and a reachable MongoDB server. Use an existing Atlas database or run MongoDB locally. The integration tests also require the `mongod` executable.

From the repository root, install all six packages using the committed lockfiles.

```bash
for package in backend backend/admin-module backend/student-module \
  frontend/main-dashboard frontend/admin-module frontend/student-module; do
  npm --prefix "$package" ci || exit 1
done

[ -f .env ] || cp .env.example .env
./start-all.sh
```

The sample configuration uses `mongodb://127.0.0.1:27017/university_system`. Set `MONGO_URI` in the root `.env` before starting if the app should use Atlas or another MongoDB server. The launcher builds all three browser apps, then starts the gateway and both APIs. Once the builds exist, restart the stack with `npm --prefix backend start` to reuse them. Stop the stack with Ctrl+C.

| Page or endpoint | Local address |
| --- | --- |
| Landing page | [http://localhost:3000/](http://localhost:3000/) |
| Administrator portal | [http://localhost:3000/admin](http://localhost:3000/admin) |
| Student portal | [http://localhost:3000/student](http://localhost:3000/student) |
| Readiness check | [http://localhost:3000/health](http://localhost:3000/health) |

### First administrator and student approval

1. With an empty database, set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` in your local `.env` or your deployment's secret settings. The password must contain at least 16 characters and fit within 72 UTF-8 bytes.
2. Start the application. It creates the first administrator only while the administrator collection is empty. Remove the two bootstrap settings once the administrator account exists.
3. On the student sign-in page, select **Request student access** and submit the form. Its public API is `POST /api/student/auth/register` with the student's `name`, `email`, `studentId`, `department`, `year`, `semester`, and `password`.
4. Sign in at `/admin` and open **Students → Pending Approvals**. Approve or reject the request. Approved students can sign in at `/student` using their registered email and password.

When connecting to a database that already contains administrator accounts, use an existing administrator login.

### Course assignments and notifications

- In **Admin → Students**, find the student, select **Manage courses**, then assign or remove a course. The student sees the resulting enrollment in **My Courses** and on their dashboard.
- In **Admin → Notifications**, select **Create notification**. Choose **Students Only** or select a specific student. Immediate notices appear in the student's **Notifications** and dashboard. Those pages refresh their data every 30 seconds while open.

## Architecture and project layout

```mermaid
flowchart LR
    Browser["Landing page and portals"] --> Gateway["Public gateway"]
    Gateway --> Admin["Admin API · loopback 5050"]
    Gateway --> Student["Student API and Socket.IO · loopback 5004"]
    Admin --> DB[("MongoDB")]
    Student --> DB
```

The browser apps use React, TypeScript, and React Router. Node.js and Express run the gateway and APIs. Mongoose reads and writes MongoDB records, and Socket.IO handles student connections.

| Path | Purpose |
| --- | --- |
| [frontend/main-dashboard/](frontend/main-dashboard/) | Landing page and portal navigation |
| [frontend/admin-module/](frontend/admin-module/) | Administrator interface |
| [frontend/student-module/](frontend/student-module/) | Student interface |
| [backend/gateway.js](backend/gateway.js) | Static builds, API forwarding, WebSocket forwarding, and readiness checks |
| [backend/server.js](backend/server.js) | Process launcher and environment loading |
| [backend/admin-module/](backend/admin-module/) | Administrator authentication and management routes |
| [backend/student-module/](backend/student-module/) | Student authentication, registration catalogs, academic routes, and sockets |
| [backend/sessions.js](backend/sessions.js) | MongoDB-backed sessions and cookie handling |
| [backend/tests/security.test.js](backend/tests/security.test.js) | Full-stack security integration suite |
| [Dockerfile](Dockerfile) and [render.yaml](render.yaml) | Container build and Render Blueprint |

Both APIs use the database selected by `MONGO_URI`. The primary collections hold administrators, students, faculty, departments, courses, attendance, grades, results, fees, notifications, reports, resources, and inventory. The `udmssessions` collection holds session records. See [ARCHITECTURE.md](ARCHITECTURE.md) for the service and data model overview.

## Configuration

| Setting | Default or behavior |
| --- | --- |
| `MONGO_URI` | Local development defaults to `mongodb://127.0.0.1:27017/university_system`. Set explicitly in production, including the database name in the URI. |
| `PORT` / `APP_PORT` | The gateway uses `PORT` first, then `APP_PORT`, then `3000`. Render supplies `PORT`. |
| `APP_HOST` | Defaults to `127.0.0.1` in development and `0.0.0.0` in production. |
| `ADMIN_API_PORT` / `STUDENT_API_PORT` | The internal APIs listen on loopback at `5050` and `5004`. |
| `APP_ORIGINS` | Comma-separated browser origins. Defaults to the Render external URL when available or to `http://localhost:3000`. |
| `TRUST_PROXY` | Defaults to `false`. The Render Blueprint sets it to `true`, which configures one trusted proxy hop. |
| `NODE_ENV` | The Docker runtime sets `production`. Production session cookies require HTTPS. |
| `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD` | Optional secrets for creating the first administrator in an empty database. |

Use [`.env.example`](.env.example) as the local template. Keep real credentials in the ignored `.env` or a deployment secret store. The frontend builds use same-origin API and socket paths by default. Deploying through the gateway keeps both browser portals and their session cookies on the same origin.

## API reference

Use the public gateway when calling the APIs. The browser manages authentication through the session cookie issued by the corresponding portal's login response. Protected requests load the account and validate the session on the server.

| Method | Gateway path | Access and purpose |
| --- | --- | --- |
| `GET` | `/health` | Public readiness. Returns `200` when the three frontend builds and both database-connected APIs are ready, otherwise `503`. |
| `GET` | `/api/admin/departments/public` | Public active department names. |
| `POST` | `/api/admin/auth/login` | Starts an administrator session. |
| `GET` | `/api/admin/auth/profile` | Returns the signed-in administrator. |
| `POST` | `/api/admin/auth/logout` | Ends the administrator session. |
| `POST` | `/api/admin/auth/register-admin` | Allows an existing administrator to create another administrator. |
| `GET` | `/api/admin/students/pending` | Lists applications awaiting administrator review. |
| `PATCH` | `/api/admin/students/:id/approve`, `/api/admin/students/:id/reject` | Changes student approval and activation state. |
| `POST` | `/api/student/auth/register` | Submits a public student application. |
| `GET` | `/api/student/registration/departments` | Lists departments for the public registration catalog. |
| `GET` | `/api/student/registration/courses/:department` | Lists active courses for a department. |
| `GET` | `/api/student/registration/course/:courseId` | Looks up an active course. |
| `POST` | `/api/student/auth/login` | Starts a session for an approved, active student. |
| `GET`, `PUT` | `/api/student/auth/profile` | Reads or updates the signed-in student's permitted profile fields. |
| `PUT` | `/api/student/auth/change-password` | Changes the password and invalidates the account's existing sessions. |
| `POST` | `/api/student/auth/logout` | Ends the student session. |
| `GET` | `/api/student/student/dashboard` | Returns the student's dashboard. |
| `GET` | `/api/student/student/{courses,grades,attendance,notifications,fees,results}` | Returns the signed-in student's corresponding records. Substitute one resource name for the braces. |
| Socket.IO | `/student-socket` | Uses the student session to join the account's private room. |

Additional administration routes cover students, departments, courses, faculty, attendance, grades, notifications, reports, resources, and inventory. See the [administrator route index](backend/admin-module/routes/index.js) and the [student route mounts](backend/student-module/server.js) for the implementation.

## Security and sessions

- Each portal uses a separate HttpOnly, SameSite=Lax session cookie. Production cookies include Secure and use the `__Host-` prefix.
- MongoDB stores hashed session identifiers with an absolute lifetime of eight hours. Protected routes recheck account eligibility. Logout revokes the current session, password changes invalidate all sessions for the account, and student rejection invalidates existing sessions even if the student is approved again.
- Student sockets validate the session on connect and recheck it every 15 seconds. Students can access their own records. Administrator management routes require an eligible administrator.
- The application uses bcrypt for passwords, Helmet for response security headers, a browser origin allowlist, and `Cache-Control: no-store` on API responses.

| Limit per client address | Default |
| --- | --- |
| Combined gateway API traffic | 120 requests per 15 minutes |
| Each module API | 120 requests per 15 minutes |
| Login | 10 attempts per portal per 15 minutes |
| Public student registration | 5 requests per hour |
| Student password change | 10 attempts per 15 minutes |
| Student Socket.IO | 30 connection attempts per 15 minutes |

Throttled HTTP requests receive `429 Too Many Requests` and a `Retry-After` header. Rate counters live in memory and reset when their process restarts. A consistent quota across multiple gateway instances would require a shared store. See [SECURITY.md](SECURITY.md) for the security and deployment configuration.

## MongoDB Atlas and Render

1. In Atlas, have a database user with `readWrite` access to the database named in `MONGO_URI`. Allow connections from the deployment environment using the Atlas network-access settings.
2. In Render, create a Blueprint from this GitHub repository and select `main`. The [Blueprint](render.yaml) creates one Docker web service. The container serves the three builds and runs both APIs inside that service.
3. Set `MONGO_URI` in Render's secret settings. For an empty database, supply the optional bootstrap credentials for the first administrator. For a custom domain, set `APP_ORIGINS` to the approved HTTPS origin or comma-separated origins.
4. Deploy, then check `/health`, `/admin`, and `/student` at the Render service URL. Confirm that login and student approval work against the intended database.
5. Trigger subsequent deployments from Render after updating the branch. Automatic deployments are disabled in the checked-in Blueprint.

The Docker build context excludes environment files, local database exports, installed dependencies, and generated builds. For an existing-database migration, back up the source, restore into an empty target, compare collection counts and indexes, then switch `MONGO_URI`. Preserve the source until application checks against Atlas pass.

## Code0 development activities

These activities used the Code0 VS Code extension to trace application behavior and improve a validation message. The checks were run against an isolated database with sample records.

| Activity | What Code0 helped with | Independent check | Outcome |
| --- | --- | --- | --- |
| Student access and approval | Traced the request form, API routing, MongoDB student record, administrator approval, and sign-in eligibility. | Checked the route and eligibility code, then exercised request submission, approval, and student sign-in in Chrome. The integration suite also covered pending and rejected sign-in attempts. | A pending or rejected student could not sign in. Approval set the account to approved and active, allowing sign-in. |
| Student notification visibility | Explained how the query selects broadcasts and targeted notices, and located the assertions for two different students. | Ran the [integration suite](backend/tests/security.test.js) to check both students' responses, then confirmed a targeted notice appeared in the intended student's browser. Also checked the query's delivery-date condition for scheduled notices. | Both students saw the broadcast. Only the intended student saw the targeted notice. A future-scheduled notice stayed hidden until sent in the test. |
| Access request validation feedback | Updated the form to display the backend's first validation error together with its field name. | Submitted a whitespace-only name in Chrome, confirmed the validation banner identified the name field, then corrected the name and resubmitted. | The error identified which field to fix, and the corrected request reached the administrator approval queue. |

## Tests, smoke checks, and troubleshooting

Run the integration suite after installing dependencies and building all three frontend apps. It starts a temporary local MongoDB instance and exercises the whole stack through the gateway.

```bash
npm --prefix backend test
```

The suite covers portal availability, access to public and protected routes, administrator and student role isolation, student record ownership, WebSocket authorization, session persistence and revocation, and HTTP rate limiting. To check a running development stack quickly:

```bash
curl -i http://localhost:3000/health
curl -i http://localhost:3000/api/student/registration/departments
curl -i http://localhost:3000/api/admin/auth/profile
```

Expect `200` from the first two requests once the service is ready and `401` from the last request without an administrator session.

| Symptom | What to check |
| --- | --- |
| `/health` returns `503` | Confirm all three builds exist and both API startup logs show that their databases and indexes initialized. |
| An API returns `502` | Confirm both internal API processes started and their port settings match the gateway configuration. |
| The Atlas connection fails | Verify the database name, database user permissions, network access, and URI in the runtime environment. |
| Sign-in succeeds but the browser cannot stay signed in | Check the portal origin, allowed origins, cookies, and HTTPS in production. |
| A student account cannot sign in | Confirm an administrator approved the application and the account is active. |
| A request returns `429` | Wait for the period specified by `Retry-After`. |
