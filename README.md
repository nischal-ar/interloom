# 🚀 InternLoom — Talent Matching Platform

> A full-stack internship and job matching platform that intelligently connects students with companies using a smart skill-based matching engine.

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Tech Stack](#-tech-stack)
- [Features](#-features)
- [Project Structure](#-project-structure)
- [Database Schema](#-database-schema)
- [API Reference](#-api-reference)
- [Matching Engine](#-matching-engine)
- [Setup & Installation](#-setup--installation)
- [Environment Variables](#-environment-variables)
- [Seeding the Database](#-seeding-the-database)
- [Running Tests](#-running-tests)
- [Demo Credentials](#-demo-credentials)
- [Edge Cases Handled](#-edge-cases-handled)

---

## 🌟 Overview

**InternLoom** is a hackathon project that helps students discover internships perfectly matched to their skills, branch, and graduation year. Companies post listings, students apply, and the system ranks candidates by a computed match score — no manual filtering needed.

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, React Router DOM v7, TailwindCSS v4, Axios, Lucide React, React Hot Toast |
| **Backend** | Node.js, Express.js |
| **ORM / DB** | Prisma ORM + PostgreSQL |
| **Auth** | JWT (Access + Refresh Tokens), bcryptjs |
| **Email** | Nodemailer (Gmail SMTP / Ethereal fallback) |
| **Build Tool** | Vite 8 |
| **Linting** | OxLint |

---

## ✅ Features

### 👩‍🎓 Student Features
- Register with a **college email** (`.edu` / `.ac.in` domain only)
- **Email OTP verification** before applying to jobs
- Build a detailed profile: college, branch, CGPA, skills, GitHub, LinkedIn, resume, bio
- Browse active job listings **sorted by match score**
- Apply to listings with a cover letter
- Withdraw applications (only `submitted` status)
- View all applications and their current status
- Receive real-time notifications for every status change

### 🏢 Company Features
- Register a company account (requires admin approval before posting)
- Create job listings with required/preferred skills, stipend, location, deadline
- Manage listing status: `draft → active → closed`
- View applicants for each listing, ranked by match score
- Update application statuses: `submitted → under review → shortlisted → rejected → offer extended`
- Bulk-update applicant statuses
- Receive notifications when new applications arrive

### ⚙️ System / Security Features
- **JWT Auth** with access tokens (1h) and refresh tokens (7d)
- **Silent token refresh** — expired access tokens are automatically refreshed on the frontend
- **Role-based access control** — student routes and company routes are fully separated
- **Rate limiting** — 100 requests per 15-minute window per IP (custom, no external library)
- **Audit logging** — every create/update/delete is logged with before/after state
- **Concurrent apply protection** — `SELECT ... FOR UPDATE` row-level locking prevents over-subscription
- **Email OTP** — 6-digit codes with 10-minute expiry, old OTPs deleted on new generation
- **Resend OTP** — dedicated `/api/auth/resend-otp` endpoint

---

## 📁 Project Structure

```
internloom/
├── src/                            # React Frontend
│   ├── App.jsx                     # Root router with all routes
│   ├── main.jsx
│   ├── index.css
│   ├── context/
│   │   └── AuthContext.jsx         # Global auth state (user, role, tokens)
│   ├── routes/
│   │   └── ProtectedRoute.jsx      # Role-based route guard
│   ├── layouts/
│   │   ├── PageLayout.jsx          # Shell for all protected pages
│   │   ├── Sidebar.jsx             # Role-aware navigation sidebar
│   │   └── TopNavbar.jsx           # Top bar with user info + logout
│   ├── components/
│   │   ├── ui/
│   │   │   ├── Button.jsx
│   │   │   ├── Input.jsx
│   │   │   ├── Badge.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── Pagination.jsx
│   │   │   └── Spinner.jsx
│   │   ├── forms/
│   │   │   └── SkillsInput.jsx
│   │   └── tables/
│   │       └── Table.jsx
│   ├── pages/
│   │   ├── public/                 # LandingPage, StudentLogin/Register, CompanyLogin/Register
│   │   ├── student/                # Dashboard, EditProfile, JobListings, MyApplications, Notifications
│   │   └── company/                # Dashboard, CreateJob, MyJobs, Applicants, Notifications
│   └── services/
│       └── api.js                  # Axios instance + all API calls + token refresh interceptor
│
└── backend/                        # Express API
    ├── server.js                   # Entry point, middleware setup, demo company seed
    ├── .env                        # Environment variables
    ├── prisma/
    │   └── schema.prisma           # Database schema (7 models)
    └── src/
        ├── config/
        │   └── prisma.js           # Prisma client singleton
        ├── middleware/
        │   ├── auth.js             # JWT verification + role enforcement
        │   ├── rateLimiter.js      # Custom in-memory rate limiter
        │   └── auditLogger.js      # Audit log middleware
        ├── routes/
        │   ├── auth.js             # Registration, login, OTP, token refresh
        │   ├── student.js          # Student profile + applications
        │   ├── listings.js         # Browse listings + apply (with locking)
        │   ├── company.js          # Company listings + applicant management
        │   ├── notifications.js    # Notification read/mark endpoints
        │   └── audit.js            # Admin audit log endpoint
        ├── services/
        │   ├── matchingEngine.js   # Skill-based match score calculator
        │   └── emailService.js     # Nodemailer OTP email with Ethereal fallback
        └── tests/
            ├── seed_db.js          # Seed 10 students, 5 companies, 9 listings
            ├── verify_matching.js  # Matching engine verification with score table
            ├── verify_email.js     # Test email delivery
            └── raceCondition.test.js  # Concurrent apply race condition test
```

---

## 🗄 Database Schema

```
Student         — email, name, college, branch, cgpa, skills[], githubUrl, linkedinUrl, resumeUrl, bio, isEmailVerified
Company         — email, companyName, isApproved
Listing         — title, description, requiredSkills[], preferredSkills[], stipend, location, deadline, maxApplicants, status
Application     — studentId, listingId, coverLetter, matchScore, status (unique per student+listing)
Notification    — userId, userType, message, isRead
AuditLog        — actorId, actorType, action, resource, beforeState (JSON), afterState (JSON)
OTP             — email, otp, expiresAt
```

---

## 📡 API Reference

### Auth — `/api/auth`
| Method | Endpoint | Description |
|---|---|---|
| POST | `/student/register` | Register student, auto-send OTP |
| POST | `/student/login` | Login → access + refresh tokens |
| POST | `/company/register` | Register company (pending approval) |
| POST | `/company/login` | Login → access + refresh tokens |
| POST | `/send-otp` | Generate & email OTP |
| POST | `/resend-otp` | Regenerate & re-email OTP |
| POST | `/verify-otp` | Validate OTP, set `isEmailVerified=true` |
| POST | `/refresh` | Refresh access token |
| POST | `/logout` | Logout |

### Student — `/api/student` *(requires auth + student role)*
| Method | Endpoint | Description |
|---|---|---|
| GET | `/profile` | Get own profile + completeness score |
| PUT | `/profile` | Update profile fields |
| DELETE | `/profile` | Delete account (blocks if active applications) |
| GET | `/applications` | Paginated list of own applications |
| DELETE | `/applications/:id` | Withdraw a `submitted` application |

### Listings — `/api/listings` *(requires auth + student role)*
| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Browse active listings, sorted by match score |
| GET | `/:id` | Single listing detail |
| POST | `/:id/apply` | Apply to listing (race-condition safe) |

### Company — `/api/company` *(requires auth + company role)*
| Method | Endpoint | Description |
|---|---|---|
| GET | `/profile` | Get company profile |
| POST | `/listings` | Create a new listing |
| PUT | `/listings/:id` | Edit listing (enforces status transition rules) |
| GET | `/listings` | Get own listings (paginated) |
| GET | `/listings/:id/applicants` | Get applicants sorted by match score |
| PATCH | `/applications/:id/status` | Update single application status |
| PATCH | `/listings/:id/applications/bulk-status` | Bulk update application statuses |

### Notifications — `/api/notifications` *(requires auth)*
| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Get all notifications |
| PATCH | `/:id/read` | Mark one notification as read |
| PATCH | `/read-all` | Mark all as read |

### Audit — `/api/audit` *(admin)*
| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Retrieve full audit log |

### Health
```
GET /api/health
→ { "success": true, "message": "InternLoom API is running", "timestamp": "..." }
```

---

## 🎯 Matching Engine

Each student–listing pair gets a **score out of 100** computed at query time:

| Factor | Weight | How |
|---|---|---|
| **Skill Overlap** | 50 pts | Required skills (×0.7) + Preferred skills (×0.3) overlap ratio |
| **Branch & Grad Year Alignment** | 20 pts | Branch mentioned in job text (10) + Grad year match (10) |
| **Profile Completeness** | 20 pts | (filled fields out of 10) × 20 |
| **Listing Recency** | 10 pts | Full 10 pts if < 2 days old; linear decay to 0 at 30 days |

Listings are returned **sorted by match score descending** so the best-fit jobs always appear first.

---

## 🔧 Setup & Installation

### Prerequisites
- Node.js ≥ 18
- PostgreSQL running locally (or a cloud URL)

### 1. Clone & install frontend dependencies
```bash
git clone https://github.com/nischal-ar/interloom.git
cd interloom
npm install
```

### 2. Install backend dependencies
```bash
cd backend
npm install
```

### 3. Configure environment variables
```bash
# backend/.env
cp backend/.env.example backend/.env   # then fill in values
```

### 4. Run Prisma migrations
```bash
cd backend
npx prisma migrate dev
npx prisma generate
```

### 5. Seed demo data
```bash
node tests/seed_db.js
```

### 6. Start both servers
```bash
# Terminal 1 — Backend
cd backend
npm start          # or npm run dev for nodemon

# Terminal 2 — Frontend
cd ..
npm run dev
```

Frontend runs at **http://localhost:5173**  
Backend API at **http://localhost:5000/api**

---

## 🔐 Environment Variables

### `backend/.env`
```env
PORT=5000
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/Talent_Matching?schema=public"
JWT_SECRET=your-jwt-secret
JWT_REFRESH_SECRET=your-refresh-secret

# Gmail SMTP (requires App Password when 2FA is ON)
EMAIL_USER="you@gmail.com"
EMAIL_PASS="your-16-char-app-password"

# If EMAIL_USER/EMAIL_PASS are absent, Ethereal test-SMTP is used automatically
# → OTP preview URLs are printed in the server console
```

### `.env` (root — frontend)
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 🌱 Seeding the Database

```bash
cd backend
node tests/seed_db.js
```

Seeds:
- **5 companies** (4 approved, 1 pending)
- **10 students** (varied branches, skills, CGPA — 1 unverified)
- **9 job listings** (7 active, 2 draft)

Safe to run multiple times — skips already-existing records.

---

## 🧪 Running Tests

### Race Condition Test (Bonus B)
Verifies that only 1 of 5 concurrent applications to a 1-slot listing succeeds:
```bash
# Start backend first, then:
node tests/raceCondition.test.js
```

### Matching Engine Verification
Seeds test students, runs match scores for all combinations, prints ranked table:
```bash
node tests/verify_matching.js
```

### Email Delivery Test
Checks that Nodemailer can connect and send (or falls back to Ethereal):
```bash
node tests/verify_email.js
```

---

## 🔑 Demo Credentials

All seeded accounts use: **`password123`**

### Students
| Email | Profile |
|---|---|
| `aarav.mehta@iit.ac.in` | IIT Bombay, CSE, CGPA 9.4, AI/ML skills |
| `priya.krishnan@nit.ac.in` | NIT Trichy, IT, CGPA 8.7, Full Stack |
| `rohan.das@vit.edu` | VIT Vellore, CSE, CGPA 8.1, Backend |
| `sneha.pillai@bits.edu.in` | BITS Pilani, ECE, CGPA 8.9, Embedded |
| `kiran.joshi@manipal.edu` | Manipal, CSE, CGPA 7.8, Java/AWS |
| `ananya.iyer@srm.edu.in` | SRM, IT, CGPA 8.3, Data Science |
| `meera.nambiar@college.ac.in` | Christ University, CSE, Flutter/Mobile |
| `nisha.bose@lpu.edu.in` | LPU, CSE, Cybersecurity |
| `arjun.rawat@edu.in` | Thapar, EEE — **email unverified** |

### Companies
| Email | Company |
|---|---|
| `hr@technovate.io` | Technovate Solutions |
| `careers@databridge.ai` | DataBridge AI |
| `internships@cloudzap.com` | CloudZap Technologies |
| `jobs@greenfintech.in` | GreenFintech India |
| `talent@medivision.co` | MediVision *(pending approval)* |
| `seed-company@internloom.com` | InternLoom Demo Co. *(auto-seeded)* — `password123` |

---

## 🧠 Edge Cases Handled

| Scenario | Handling |
|---|---|
| **Email change after verification** | Sets `isEmailVerified=false`; student can still log in but cannot apply until re-verified |
| **Skills edited on active listing** | Match scores are computed at query time — changes reflect instantly, no DB update needed |
| **Auto-closed listing re-opening** | If a listing closed due to cap and a student withdraws, it automatically re-opens to `active` |
| **Concurrent apply race condition** | `SELECT ... FOR UPDATE` inside a Prisma transaction ensures exactly one winner per slot |
| **Email SMTP failure** | Server logs the error + OTP to console; never crashes |
| **Personal email on student register** | Blocked at API level (gmail, yahoo, outlook, hotmail rejected) |
| **Deleting profile with active applications** | Blocked — student must withdraw all `submitted` applications first |
| **Company not approved** | Login succeeds but all company-action endpoints return 403 |

---

## 📄 License

MIT — built for hackathon purposes.
