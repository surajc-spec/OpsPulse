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

### Overview Dashboard
![OpsPulse Overview Dashboard](./Screenshot%202026-12-23%20170647.png)

### Incidents Search & Filtering
![OpsPulse Incidents View](./Screenshot%202026-12-23%20170637.png)

### Services Management
![OpsPulse Services View](./Screenshot%202026-12-23%20170642.png)

---

## AI Development Experience — Code0 (CodeZero)

During development, **Code0 (Frigga CodeZero VS Code Extension)** was used alongside Git-based incremental workflows. Below are the specific development activities completed with Code0:

1. **End-to-End Attachment Flow Trace (`Code-Zero` Lead)**
   - **How it helped:** Indexed the repository and traced the full 8-step upload flow across `client/src/components/IncidentDetailModal.jsx` (lines 44–56, 121–137) → `App.jsx` → `services/api.js` → `incidentRoutes.js` → `upload.js` → `incidentController.js` → `storageService.js` → `Incident.js`.
   - **Independently verified:** Cross-checked every cited file and line range against the actual source code and Mongoose `attachmentSchema`.
   - **Outcome:** Confirmed clean separation between client FormData handling, Multer validation, R2 upload, and MongoDB persistence.

2. **Cloud Storage & Upload Security Audit (`Security Reviewer` Specialist)**
   - **How it helped:** Audited `server/src/middleware/upload.js`, `server/src/services/storageService.js`, `server/src/routes/incidentRoutes.js`, and `server/src/app.js`. Flagged spoofable client-supplied MIME types, user-controlled filenames in R2 object keys, missing `Content-Disposition: attachment`, raw R2 SDK error message exposure, and open routes (accepted as an intentional demo trade-off).
   - **Independently verified:** Inspected `app.js` and `env.js` to confirm no secrets are hardcoded and verified each finding in code.
   - **Outcome:** Hardened `upload.js` (strict MIME-to-extension matching) and `storageService.js` (pure UUID object keys `incidents/<uuid><ext>`, `ContentDisposition: 'attachment'`, and genericized `502` error responses), then re-ran `npm test` (5/5 passing).

3. **Edge-Case Test Generation & Verification (`Test Writer` Specialist)**
   - **How it helped:** Reviewed `server/tests/api.test.js` and `server/src/middleware/errorHandler.js`, identifying untested upload edge cases: files exceeding the 5 MB Multer limit (`LIMIT_FILE_SIZE`) and requests missing the `file` field.
   - **Independently verified:** Added the edge-case test to `server/tests/api.test.js`, ran `cd server; npm test` (`vitest run`) locally against `mongodb-memory-server`, and observed all 6 integration tests pass.
   - **Outcome:** Expanded regression coverage across CRUD, validation, R2 mocks, and upload limit guards (6/6 passing).

4. **Pre-Submission Error-Handling Audit (`PR Reviewer` Specialist)**
   - **How it helped:** Reviewed `server/src/**/*.js` for missing error handling and edge cases, flagging a potential missing 404 guard in `deleteIncidentAttachment` (`incidentController.js:174-180`) and unhandled R2 delete errors in `storageService.js:64-75`.
   - **Independently verified:** Inspected `incidentController.js` lines 174–177 and confirmed the `404` guard (`if (!attachment) throw new AppError('Attachment not found', 404)`) was already present (rejected the false positive), while confirming `deleteAttachment` in `storageService.js` lacked a `try/catch` wrapper.
   - **Outcome:** Wrapped `DeleteObjectCommand` in `storageService.js` with `try/catch` returning a clean `502 AppError`, and re-ran `npm test` (6/6 passing) and `vite build`.
