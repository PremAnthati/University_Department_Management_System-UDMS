# University Department Management System Architecture

UDMS has a landing dashboard and two browser portals. The admin portal manages departmental records, and the student portal displays each signed-in student’s academic and account information. Each portal calls its own API. The APIs share records through MongoDB.

```mermaid
flowchart LR
    Landing[Main dashboard] --> AdminUI[Admin portal]
    Landing --> StudentUI[Student portal]
    AdminUI --> Gateway[Public gateway]
    StudentUI --> Gateway
    Gateway --> AdminAPI[Admin API]
    Gateway --> StudentAPI[Student API and notification socket]
    AdminAPI --> DB[(MongoDB)]
    StudentAPI --> DB
```

## Framework

All three browser apps use React, TypeScript, React Router, and Create React App (`react-scripts`). The admin and student portals use Axios for JSON API requests. The server processes run Node.js with Express and use Mongoose for database access.

| Component | Public path or internal port | Responsibility |
| --- | --- | --- |
| [Gateway](backend/gateway.js) | Port `3000` locally | Serves the browser builds and proxies API and WebSocket traffic. |
| [Main dashboard](frontend/main-dashboard/src/pages/MainDashboard.tsx) | `/` | Links to both portals. |
| [Admin portal](frontend/admin-module/src/App.tsx) | `/admin` | Manages students, faculty, courses, attendance, grades, notifications, reports, resources, and inventory. |
| [Student portal](frontend/student-module/src/App.tsx) | `/student` | Displays the dashboard, profile, courses, attendance, grades, results, fees, and notifications. |
| [Admin API](backend/admin-module/server.js) | Loopback port `5050` | Serves administrator authentication and management routes through `/api/admin`. |
| [Student API](backend/student-module/server.js) | Loopback port `5004` | Serves student authentication, registration, and academic data through `/api/student`. |

## Database

Both APIs read `MONGO_URI` and use the database specified in that URI. The local default is `university_system` at `127.0.0.1:27017`.

| Data | Key collections | How the portals use it |
| --- | --- | --- |
| Accounts and sessions | `admins`, `students`, `udmssessions` | The APIs authenticate their respective accounts and check the session and account state. |
| Academic records | `departments`, `courses`, `attendances`, `grades`, `results` | Administrators manage records, and students read their own records and the course catalog. |
| Fees and notices | `fees`, `notifications` | Students read fee records and notices addressed to them or to student audiences. Administrators manage notices. |
| Administration | `faculties`, `reports`, `resources`, `inventories` | Administrators manage departmental operations. |

Both APIs use MongoDB ObjectIds to link academic records. Their Mongoose schemas share some collections, so changes to fields and relationships can affect both portals.

## Authentication and authorization

Each portal uses its own HttpOnly session cookie. The APIs authenticate passwords with bcrypt and verify MongoDB-backed sessions on protected requests. Administrator management routes require an eligible administrator account. Student registration creates a pending, inactive account, and student access requires approval and activation. The same student session authorizes the student notification socket. See the [security guide](SECURITY.md) for rate limits, expiration, revocation, and deployment configuration.

## Integrations

| Integration | Implementation |
| --- | --- |
| Portal routing and REST | Both portals use the gateway origin. [Gateway](backend/gateway.js) |
| Registration and academic data | The student API reads registration catalogs from MongoDB. The administrator API manages student approval and academic records. [Student management routes](backend/admin-module/routes/students.js) |
| In-app notifications | Administrators record notices in MongoDB, and students retrieve sent notices over REST. The gateway forwards `/student-socket` to the student API. The application currently retrieves notification data through REST. [Student dashboard routes](backend/student-module/routes/dashboard.js) |
| Documents | Student records store document type, filename, and URL. [Document metadata route](backend/admin-module/routes/students.js) |
| Local data imports | Node.js and Python seed scripts load demo or normalized data directly into MongoDB. Some scripts replace existing records. [Student seed script](backend/student-module/seed-data.js) · [Attendance importer](seed_attendance.py) · [Grades importer](seed_grades.py) |

The fee screen displays payment status from MongoDB and directs students to the accounts department for payment details. The notification model lists email and SMS as channel values. The implemented delivery flow uses in-app records. [Fee view](frontend/student-module/src/pages/Fees.tsx) · [Notification model](backend/admin-module/models/Notification.js) · [Notification routes](backend/admin-module/routes/notifications.js)

## Runtime configuration

The [security and deployment guide](SECURITY.md) describes local startup, the Render Blueprint, and production settings. The [launcher](backend/server.js) starts the gateway and both APIs. Database import scripts run independently.
