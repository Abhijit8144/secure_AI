---
name: securecode-ai
description: Architecture, security invariants, API endpoints, and development workflow for the SecureCode AI (MERN) Code Review & Security Auditor platform.
---

# SecureCode AI — Project Skill

Use this skill when developing, testing, or extending **SecureCode AI**, a MERN stack Static Application Security Testing (SAST), AI Code Review, and Security Auditing platform.

## Repository Layout

```text
securecode-ai/
├── backend/
│   ├── config/          # Environment (env.js) & MongoDB connection (db.js)
│   ├── controllers/     # authController, scanController, reportController, adminController
│   ├── middleware/      # JWT auth, rateLimiter, Multer upload, errorHandler
│   ├── models/          # User, Scan, AuditLog
│   ├── routes/          # /api/auth, /api/scans, /api/reports, /api/admin
│   ├── services/        # sastEngine, aiAnalyzer, zipScanner, githubScanner, pdfReportService
│   ├── tests/           # node --test unit tests
│   ├── app.js           # Express app (helmet, cors, NoSQL guard, routes)
│   └── server.js        # Server entrypoint & optional admin seed
└── frontend/
    └── src/
        ├── components/  # CodeEditorPanel, DiffFixViewer, GitHubRepoSection, ScoreGauge, etc.
        ├── context/     # AuthContext, ThemeContext (Dark/Light mode)
        ├── layouts/     # DashboardLayout (sidebar + theme toggle)
        ├── pages/       # 13 pages (Landing, Auth, Dashboard, CodeReview, Scanner, GitHubRepo, etc.)
        ├── services/    # Axios API client (services/api.js)
        └── utils/       # Language definitions & filename detection (constants.js)
```

## Non-Negotiable Security Invariants

1. **Never execute untrusted user code**: All analysis in `sastEngine.js` and `zipScanner.js` must remain static/in-memory only.
2. **Prompt-injection isolation**: In `aiAnalyzer.js`, wrap analyzed code inside `<untrusted_source_code>` delimiters and validate AI JSON output strictly.
3. **Finding provenance**: Always tag deterministic findings as `verificationSource: 'static-analysis'` and AI findings as `verificationSource: 'ai-advisory'`.
4. **No auto-modification**: Fix suggestions in `DiffFixViewer.jsx` and `AiFixSuggestionsPage.jsx` must never alter original code without explicit user approval.
5. **Safe uploads & archives**: Enforce extension/MIME validation, reject null-byte binary files, prevent Zip-Slip (`..` / absolute paths) and Zip-Bombs (2 MB / 60-file cap), and always delete temporary upload files in `finally`.
6. **SSRF protection**: `githubScanner.js` must only fetch from validated `github.com` / `api.github.com` URLs via `parseGitHubUrl`.
7. **Tenant isolation**: All scan and report queries must scope by `{ user: req.user._id }` unless inside `admin`-only endpoints.

## Commands (Windows PowerShell)

### Run Backend Tests
```powershell
cd "d:\AI code review\securecode-ai\backend"
npm test
```

### Build Frontend
```powershell
cd "d:\AI code review\securecode-ai\frontend"
npm run build
```

### Run Development Servers
```powershell
# Backend (default port 5001 in .env)
cd "d:\AI code review\securecode-ai\backend"
npm run dev

# Frontend (port 5173)
cd "d:\AI code review\securecode-ai\frontend"
npm run dev
```

