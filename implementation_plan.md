# InternLoom Backend API — Implementation Plan

## Goal
Build a robust, modular, and secure RESTful backend API in Node.js (Express) with MongoDB (Mongoose) to support the InternLoom talent matching system. The backend will integrate seamlessly with the React frontend and satisfy all functional, technical, and bonus requirements.

---

## User Review Required

> [!IMPORTANT]
> - **Database choice**: We verified that MongoDB is running locally on port 27017 and is fully accessible without credentials, whereas PostgreSQL requires password credentials that are not configured. We will proceed with MongoDB using Mongoose schemas.
> - **Pre-approved company**: As required, we will seed a pre-approved company in the DB on startup (`seed-company@internloom.com` / `password123`) so the company flow can be tested immediately without waiting for admin approval.

---

## Open Questions

> [!WARNING]
> None at the moment. We have a clear path to implement all requirements, including the tricky edge cases and bonus features.

---

## Proposed Changes

We will create a `backend/` folder in the workspace. This isolates backend code from the root React application.

### [Component Name] Backend Architecture

#### [NEW] [package.json](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/package.json)
Contains all scripts, dependencies (`express`, `mongoose`, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`, `morgan`).

#### [NEW] [server.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/server.js)
Entry point of the Express server. Initializes MongoDB connection, seeds the demo company, sets up global middlewares, and registers API routers.

#### [NEW] [src/config/db.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/config/db.js)
Handles connection to MongoDB.

#### [NEW] [src/models/](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/models/)
Mongoose models for schema definition and indexing:
- [Student.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/models/Student.js): Student schema with email validation, profile fields, and virtual/method to compute the completeness score.
- [Company.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/models/Company.js): Company schema.
- [Listing.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/models/Listing.js): Job listing schema.
- [Application.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/models/Application.js): Application schema with a compound unique index on `(studentId, listingId)`.
- [Notification.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/models/Notification.js): Notification schema.
- [AuditLog.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/models/AuditLog.js): Audit log schema.
- [OTP.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/models/OTP.js): OTP collection with a TTL index for auto-expiration.

#### [NEW] [src/middleware/](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/middleware/)
- [auth.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/middleware/auth.js): JWT verification middleware that decodes credentials and enforces role-based access control.
- [rateLimiter.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/middleware/rateLimiter.js): Custom in-memory rate limiter middleware (no external libraries) allowing max 100 requests per 15-minute window with a `Retry-After` header (**Bonus A**).
- [auditLogger.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/middleware/auditLogger.js): Global audit logging middleware to record mutation actions, actor details, resource states (**Bonus C**).

#### [NEW] [src/routes/](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/routes/)
Express routers for modular endpoints:
- [auth.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/routes/auth.js): Student & Company signup/login, OTP send/verify, token refresh.
- [student.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/routes/student.js): Profile get/update/delete.
- [listings.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/routes/listings.js): Create/edit/close listings, matching engine sorting (student-facing).
- [applications.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/routes/applications.js): Apply, withdraw, status update, bulk status update.
- [notifications.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/routes/notifications.js): Get, mark individual/bulk read.
- [audit.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/routes/audit.js): Admin audit log endpoint (**Bonus C**).

#### [NEW] [src/services/matchingEngine.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/src/services/matchingEngine.js)
Computes match scores between a student profile and a job listing. Scores are computed at query time using the following weights:
1. **Skill Overlap (50%)**: Weighted required skills overlap (e.g. 70% of skill score) + preferred skills overlap (30% of skill score).
2. **Branch & Grad Year (20%)**: Branch match (10%) and graduation year match (10%).
3. **Profile Completeness (20%)**: Linearly scaled completeness score of the student.
4. **Recency (10%)**: Decay function over the listing age (e.g., active listings created within 2 days get full score, decaying to 0 over 30 days).

---

## Handling Tricky Edge Cases

### Tricky Case 1: Changing Email After Verification
- If a verified student edits their email, we do **not** lock them out of their account. However, we set `isEmailVerified = false`.
- The student can still log in and view their profile, but they cannot apply to any new job listings until they re-verify their email using the OTP flow.

### Tricky Case 2: Editing Skills on Active Job Listings
- Editing required/preferred skills on an active job listing does not modify existing applications' match scores in the database (since match scores are calculated at query time when a student searches/views or a company views candidates).
- Therefore, the matching engine naturally and immediately reflects the new skills for any future queries or candidate views, meaning the company always sees the most up-to-date match scores based on the current skills list.

### Tricky Case 3: Re-opening Auto-Closed Listings
- When a student withdraws an application, we decrement the listing's `applicantCount`.
- If the listing was automatically closed because it reached the cap, and the withdrawal drops the count below the cap, we automatically re-open the listing status back to `active`. This transition from `closed` to `active` is allowed only through system-driven automatic re-openings (not manual status changes by the company, which are blocked).

---

## Verification Plan

### Automated Tests
We will write a test script [tests/raceCondition.test.js](file:///c:/Users/NISCHAL/Desktop/hackthon/backend/tests/raceCondition.test.js) to simulate 5 concurrent requests applying to a listing with 1 remaining slot (**Bonus B**).
The script will use `Promise.all` to send 5 concurrent requests and verify that exactly 1 succeeds with 200, and 4 fail with a clean validation error.

### Manual Verification
1. Boot the backend server.
2. Log in using the seeded company credentials.
3. Post a job listing (draft status).
4. Register a student with a college email, verify via OTP, complete their profile, and browse listings.
5. Apply to listings, view match scores, and verify notifications are logged.
