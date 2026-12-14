# SecureCode AI — AI Code Review & Security Auditor (MERN Stack)

An intelligent, production-oriented MERN stack platform for **Static Application Security Testing (SAST)**, **AI-powered code review**, **OWASP Top 10 vulnerability detection**, **side-by-side remediation**, and **PDF security report generation**.

---

## Features

- **Authentication & RBAC**: JWT authentication, `bcryptjs` password hashing (cost 12), protected routes, role-based access (`developer`, `reviewer`, `admin`), and account status controls.
- **Multi-Language Support**: JavaScript, TypeScript, Python, Java, C, C++, and PHP.
- **Hybrid SAST + AI Analysis**:
  - Deterministic SAST engine detects SQL Injection, XSS, CSRF, Command Injection, Path Traversal, Hardcoded Secrets, Weak Cryptography, Insecure Deserialization, SSRF, Broken Access Control, Sensitive Info Exposure, and C/C++ Buffer Overflows.
  - Clearly distinguishes `static-analysis` findings from `ai-advisory` findings.
  - Treats all submitted source code as untrusted input (never executes uploaded code; isolates code in `<untrusted_source_code>` delimiters for AI prompts).
- **AI-Powered Fix Suggestions**: Side-by-side vulnerable vs. secure code viewer with copy & explicit user-approved staging editor (never auto-modifies original code).
- **Transparent Security Scoring (0–100)**:
  - Starts at `100` and deducts per severity with per-tier caps: Critical `-25` (cap `75`), High `-15` (cap `45`), Medium `-8` (cap `32`), Low `-3` (cap `15`), Informational `-1` (cap `5`).
- **Interactive Security Dashboard**: Recharts trend & severity charts, gauges, and recent scan history.
- **Scan History & Comparison**: Search, filter by language/severity, delete, and compare two scans side-by-side.
- **PDF Security Reports**: Downloadable executive audit reports generated via `pdfkit`.
- **Safe File Upload**: Extension & MIME validation, 512 KB size limit, null-byte binary rejection, path-traversal prevention, and automatic temporary file cleanup.
- **Admin Dashboard**: User management, global vulnerability statistics, audit logs, and system health monitoring.

---

## Project Structure

```text
securecode-ai/
├── backend/
│   ├── config/          # Environment & MongoDB connection
│   ├── controllers/     # Auth, Scan, Report, Admin MVC controllers
│   ├── middleware/      # JWT auth, rate limiters, Multer upload, error handler
│   ├── models/          # User, Scan, AuditLog Mongoose schemas
│   ├── routes/          # Express REST API routes
│   ├── services/        # SAST engine, AI analyzer, PDF report generator
│   ├── tests/           # Node.js unit tests
│   ├── uploads/         # Ephemeral upload staging (auto-cleaned)
│   ├── utils/           # Scoring, validators, logger
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable UI components & Monaco editor
│   │   ├── context/     # AuthContext
│   │   ├── layouts/     # DashboardLayout
│   │   ├── pages/       # All 12 application pages
│   │   ├── services/    # Axios API client
│   │   ├── utils/       # Constants & language helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## Environment Variables

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env`:

| Variable | Description | Required |
|---|---|---|
| `PORT` | Backend server port (default `5000`) | No |
| `NODE_ENV` | `development` or `production` | Yes |
| `MONGODB_URI` | MongoDB Atlas or local connection string | Yes |
| `JWT_SECRET` | Strong random secret for signing JWTs | Yes |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`) | No |
| `CLIENT_URL` | Allowed frontend origin (e.g. `http://localhost:5173`) | Yes |
| `AI_PROVIDER` | `openai` or `gemini` | No |
| `AI_API_KEY` | API key for AI provider (optional; SAST works standalone) | No |
| `AI_MODEL` | Model name (e.g. `gpt-4o-mini` or `gemini-2.0-flash`) | No |
| `AI_API_BASE_URL` | Base URL for OpenAI-compatible endpoints | No |
| `MAX_FILE_SIZE_BYTES` | Max upload size in bytes (default `524288`) | No |
| `ADMIN_EMAIL` | Optional seed admin email on startup | No |
| `ADMIN_PASSWORD` | Optional seed admin password on startup | No |

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`:

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL (e.g. `http://localhost:5000/api`) |

---

## Local Setup & Execution (Windows PowerShell)

### 1. Backend Setup

```powershell
cd "d:\AI code review\securecode-ai\backend"
Copy-Item .env.example .env
# Edit .env with your MONGODB_URI and JWT_SECRET
npm install
npm run dev
```

### 2. Frontend Setup (new PowerShell window)

```powershell
cd "d:\AI code review\securecode-ai\frontend"
Copy-Item .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Testing

Run backend unit tests (SAST engine, validators, PDF report generation):

```powershell
cd "d:\AI code review\securecode-ai\backend"
npm test
```

Verify frontend production build:

```powershell
cd "d:\AI code review\securecode-ai\frontend"
npm run build
```

---

## REST API Documentation

Base URL: `/api`

### Authentication (`/api/auth`)
- `POST /register` — Register a new user (`name`, `email`, `password`, `organization`)
- `POST /login` — Authenticate and receive JWT token
- `POST /logout` — Log out (requires Bearer token)
- `GET /profile` — Get current user profile (requires Bearer token)
- `PUT /profile` — Update name, organization, or password (requires Bearer token)

### Scans (`/api/scans`, requires Bearer token)
- `POST /analyze` — Analyze pasted source code (`sourceCode`, `language`, `projectName`, `scanType`)
- `POST /upload` — Upload and analyze a source file (`multipart/form-data` field `file`)
- `GET /` — List user's scans (`search`, `language`, `severity`, `page`, `limit`)
- `GET /dashboard-stats` — Aggregated scores, severity breakdown, and trends
- `GET /compare?firstId=...&secondId=...` — Compare two scan records
- `GET /:id` — Get full scan details
- `DELETE /:id` — Delete a scan owned by the user

### Reports (`/api/reports`, requires Bearer token)
- `GET /:id` — Get structured JSON report summary
- `GET /:id/pdf` — Download generated PDF security report

### Admin (`/api/admin`, requires `admin` role)
- `GET /overview` — Global user/scan/vulnerability stats, system health, audit logs
- `GET /users` — List all users with scan counts
- `PATCH /users/:id` — Update user `role` or `isActive` status

---

## Production Deployment (Render + Vercel)

1. **Database**: Create a MongoDB Atlas cluster and copy the `MONGODB_URI`.
2. **Backend (Render)**:
   - Create a Web Service pointing to `securecode-ai/backend`.
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Set all environment variables (`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=https://your-vercel-app.vercel.app`, optional `AI_API_KEY`).
3. **Frontend (Vercel)**:
   - Import the repo with Root Directory set to `securecode-ai/frontend`.
   - Framework Preset: `Vite`.
   - Set `VITE_API_URL=https://your-render-backend.onrender.com/api`.
   - Deploy.

