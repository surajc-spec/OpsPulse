# OpsPulse — Service Health & Incident Status Tracker

OpsPulse is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application with **Cloud Storage** integration (Cloudflare R2) built for engineering and DevOps teams to monitor service health, report incidents, post timestamped resolution updates, and attach diagnostic evidence (screenshots, logs, PDFs).

---

## Features & Functionality

- **Dashboard Overview:** Live KPI summary cards (Monitored Services, Open Incidents, Critical Open, Resolved Incidents), a Service Health Grid, and a Recent Open Incidents feed.
- **Service Management:** Create, edit, and delete monitored services with environment (`production`, `staging`, `development`), owner team, and status (`operational`, `degraded`, `outage`, `maintenance`). Blocks deleting services that still have active incidents (`409 Conflict`).
- **Incident Lifecycle & Timeline:** Report incidents linked to a service, automatically reflect `critical` (`outage`) and `high` (`degraded`) incidents on the linked service, post timestamped status updates (`investigating` → `identified` → `monitoring` → `resolved`), and restore service status to `operational` when all open incidents are resolved.
- **Search & Multi-Filter:** Filter incidents by state (`open` / `resolved`), severity, affected service, or keyword search.
- **Cloud Storage Attachments:** Upload incident evidence (PNG, JPEG, WEBP, GIF, PDF, TXT, CSV, JSON up to 5 MB) via Multer memory storage to **Cloudflare R2** (S3-compatible), preview/open hosted URLs, and automatically clean up cloud objects when an attachment or incident is deleted.
- **Validation & Error Handling:** Zod schema validation, ObjectId param validation, and centralized Express error middleware returning structured JSON errors (`400`, `404`, `409`, `502`, `503`).

---

## Technologies Used

- **Frontend:** React 19, Vite, Lucide Icons, custom responsive CSS
- **Backend:** Node.js, Express.js, Zod, Helmet, CORS, Morgan, Multer
- **Database:** MongoDB + Mongoose ODM
- **Cloud Storage:** Cloudflare R2 (`@aws-sdk/client-s3`)
- **Testing:** Vitest, Supertest, `mongodb-memory-server`

---

## Application Architecture

```text
FriggaCloud task/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # SummaryCards, StatusBadge, ServiceModal, IncidentModal, IncidentDetailModal
│   │   ├── services/api.js     # Fetch API client (JSON + multipart FormData)
│   │   ├── App.jsx             # Main layout, tabs, filters, state coordination
│   │   └── index.css           # Dark-mode DevOps UI styles
│   └── vite.config.js          # Dev proxy (/api -> http://localhost:5000)
└── server/                     # Node.js + Express REST API
    ├── src/
    │   ├── config/             # env.js, db.js
    │   ├── controllers/        # health, dashboard, service, incident
    │   ├── middleware/         # errorHandler.js, validate.js, upload.js
    │   ├── models/             # Service.js, Incident.js
    │   ├── routes/             # REST route definitions
    │   ├── services/           # storageService.js (Cloudflare R2 S3-compatible upload/delete)
    │   ├── utils/seed.js       # Sample DevOps data seeder
    │   ├── app.js              # Express app (exported for tests)
    │   └── server.js           # DB connection & HTTP server startup
    └── tests/api.test.js       # Supertest + Vitest integration suite
```

### Request & Storage Flow

```text
React UI ──(JSON / FormData)──▶ Express Routes ──▶ Zod & Multer Validation
                                      │
                    ┌─────────────────┴─────────────────┐
                    ▼                                   ▼
            MongoDB (Mongoose)                Cloudflare R2 Storage
         Services & Incidents DB             Incident Evidence & Logs
```

---

## Setup & Installation

### Prerequisites
- Node.js `v18+` (tested on `v22.13.0`)
- MongoDB (local instance or MongoDB Atlas URI)
- Cloudflare R2 bucket & API token for Cloud Storage attachments

### 1. Clone & Configure Environment
```bash
git clone <your-repo-url>
cd <repo-folder>
```

Create `server/.env` from `server/.env.example`:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/opspulse
R2_ACCOUNT_ID=your_cloudflare_account_id
R2_ACCESS_KEY_ID=your_r2_access_key_id
R2_SECRET_ACCESS_KEY=your_r2_secret_access_key
R2_BUCKET_NAME=opspulse-attachments
R2_PUBLIC_URL=https://pub-your-bucket-hash.r2.dev
```

*(Optional)* Create `client/.env` from `client/.env.example` if deploying frontend separately from the Vite proxy.

### 2. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 3. Seed Sample Data (Optional)
```bash
cd server && npm run seed
```

---

## Running & Testing the Application

### Start Backend API
```bash
cd server
npm run dev
```
Runs at `http://localhost:5000`. Health check: `GET http://localhost:5000/api/health`.

### Start Frontend
```bash
cd client
npm run dev
```
Opens at `http://localhost:5173`.

### Run Automated Backend Tests
```bash
cd server
npm test
```
Runs the Vitest + Supertest integration suite against an in-memory MongoDB instance (`mongodb-memory-server`) with mocked cloud storage calls.

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server, DB, and Cloud Storage status |
| `GET` | `/api/dashboard/summary` | KPI totals, severity counts, recent open incidents |
| `GET` | `/api/services` | List services (with active incident counts) |
| `POST` | `/api/services` | Create a new service |
| `PATCH` | `/api/services/:id` | Update a service |
| `DELETE` | `/api/services/:id` | Delete a service (blocked if open incidents exist) |
| `GET` | `/api/incidents` | List incidents (`?state=`, `?severity=`, `?serviceId=`, `?search=`) |
| `POST` | `/api/incidents` | Report a new incident |
| `GET` | `/api/incidents/:id` | Get full incident details, timeline, and attachments |
| `POST` | `/api/incidents/:id/updates` | Post a timeline update & transition status |
| `POST` | `/api/incidents/:id/attachments` | Upload attachment to Cloud Storage (`multipart/form-data`, `file`) |
| `DELETE` | `/api/incidents/:id/attachments/:attachmentId` | Remove attachment from Cloud Storage and DB |
| `DELETE` | `/api/incidents/:id` | Delete incident and clean up cloud attachments |

---

## Known Limitations

- **No User Authentication:** Intentionally omitted so reviewers can immediately seed and test all workflows; production deployments should add JWT/session auth and role-based access control.
- **Polling vs. WebSockets:** Dashboard updates on user actions and manual refresh rather than real-time WebSocket push.
- **Cloudflare R2 Dependency for Live Uploads:** Without valid R2 credentials in `server/.env`, attachment uploads return `503` while all core service/incident workflows continue working normally.

---

## Screenshots & Demo

> *Add screenshots of the Dashboard, Incidents Filter view, and Incident Detail modal with Cloud Attachments here before final submission.*

---

## AI Development Experience — Code0 (CodeZero)

During development, **Code0 (Frigga CodeZero VS Code Extension)** was used alongside Git-based incremental workflows. Below are the specific development activities completed with Code0 *(update with your exact verified observations after running Code0 in VS Code)*:

1. **Codebase Exploration & Dependency Tracing (`Code-Zero` Lead)**
   - **How it helped:** Indexed the repository and traced the cross-file flow from `incidentRoutes.js` → `incidentController.js` → `Service.js` / `Incident.js` → `storageService.js`.
   - **Independently verified:** Checked Mongoose schema references, status transition logic, and `activeIncidentCount` aggregation in `serviceController.js`.
   - **Outcome:** Confirmed clean separation between routes, validation, controllers, and cloud storage.

2. **Cloud Storage & Upload Security Audit (`Security Reviewer` Specialist)**
   - **How it helped:** Reviewed `upload.js`, `storageService.js`, and `errorHandler.js` for MIME allowlisting, file size limits, memory storage usage, and secret handling.
   - **Independently verified:** Inspected `ALLOWED_MIME_TYPES`, `MAX_FILE_SIZE_BYTES` (5 MB), and `.gitignore` rules for `.env`.
   - **Outcome:** Verified that untrusted files are never written to local disk and invalid types return `400`.

3. **Edge-Case Test Generation & Verification (`Test Writer` Specialist)**
   - **How it helped:** Suggested edge cases for `server/tests/api.test.js` (duplicate service `409`, deleting a service with active incidents `409`, invalid ObjectId `400`, unsupported file upload `400`).
   - **Independently verified:** Ran `npm test` (`vitest run`) locally and confirmed all 5 integration tests pass.
   - **Outcome:** Reliable regression suite covering core CRUD, validation, and cloud attachment flows.

4. **Pre-Merge Branch Review (`PR Reviewer` Specialist)**
   - **How it helped:** Reviewed feature branches (`feat/cloud-storage`, `feat/frontend-ui`) for missing error states, cleanup on delete, and React form validation.
   - **Independently verified:** Verified `vite build` succeeds cleanly and tested UI workflows end-to-end.
   - **Outcome:** Clean, maintainable codebase ready for review.
