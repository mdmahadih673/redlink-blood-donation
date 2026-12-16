# Architecture Decisions — RedLink

> **Phase 2:** System Planning & Architecture Design  
> **Project:** RedLink — *Connecting Lives, Saving Lives.*  
> **Inputs:** Phase 1 Requirement Documents (`docs/requirements/*`)

---

## 1. Architectural Principles

1. **Strict Frontend/Backend Separation:** The Next.js frontend handles UI rendering, client-side state, route protection, and user interactions. The Express.js backend owns all business logic, RBAC enforcement, external payment/AI integrations, and **all** MongoDB access.
2. **No Direct Frontend Database Access:** The Next.js frontend must never connect to MongoDB directly. All persistence, authentication storage, and data queries flow through the Express.js API.
3. **Modular Backend Design:** Express.js follows a modular pattern (`routes` -> `controllers` -> `services` -> `models/repositories`) to keep domain boundaries clean and maintainable.
4. **Defense in Depth:** Authentication (Better Auth), API authorization (JWT verification), and role/status checks (RBAC middleware) are enforced independently on the backend, regardless of UI-level route guards.

---

## 2. Frontend Architecture (Next.js App Router + TypeScript)

- **Framework & Styling:** Next.js (App Router) with TypeScript and **Shadcn UI** for accessible, responsive components across mobile, tablet, and desktop.
- **Route Groups & Layouts:**
  - **Public Layout (`(public)`):** Top navbar (adapts to auth state: Logo, Donation Requests, Login when logged out; Logo, Donation Requests, Funding, Avatar dropdown with Dashboard/Logout when logged in), Banner, Featured section, Contact Us, Footer (with X logo), Public Pending Requests, Public Donor Search (Challenge), and AI Chatbot (Challenge).
  - **Auth Layout (`(auth)`):** Login and Registration pages with bidirectional navigation. Registration integrates **ImageBB** client-side/proxied upload for avatars and **Bangladesh Geocode** data for district/upazila selectors.
  - **Private Dashboard Layout (`/dashboard/*`):** Responsive **sidebar** layout (no top navbar), full-width content area, user profile section, and role-aware navigation:
    - Common: `/dashboard/profile`
    - Donor: `/dashboard`, `/dashboard/my-donation-requests`, `/dashboard/create-donation-request`
    - Admin: `/dashboard`, `/dashboard/all-users`, `/dashboard/all-blood-donation-request`
    - Volunteer: `/dashboard`, `/dashboard/all-blood-donation-request`
- **Reload & Session Resilience:**
  - Private routes must verify session state without flashing or redirecting logged-in users to `/login` on browser reload.
  - All environment-specific public keys (API base URL, ImageBB key if client-uploaded, Stripe publishable key) are stored in `NEXT_PUBLIC_*` environment variables.

**Decision Rationale:** Using Next.js App Router route groups separates public marketing/discovery pages from the sidebar-driven private dashboard cleanly, while keeping all data fetching pointed at the Express.js API.

---

## 3. Backend Architecture (Express.js + TypeScript)

- **Structure (Modular Pattern):**
  - `src/modules/auth/` — Better Auth mounting, JWT issuance/verification helpers.
  - `src/modules/users/` — Profile read/update, Admin user listing, status filtering (`active`/`blocked`), block/unblock, role promotion (`volunteer`, `admin`), public donor search (Challenge).
  - `src/modules/donation-requests/` — CRUD for donation requests, status transitions (`pending` -> `inprogress` -> `done`/`canceled`), pagination (Challenge), role-scoped queries.
  - `src/modules/funding/` — Stripe payment intent/checkout creation, payment confirmation, funding history list, total funding aggregation (Challenge).
  - `src/modules/chatbot/` — AI-powered blood donation Q&A endpoint with medical disclaimer enforcement (Challenge).
  - `src/shared/` — Express middlewares (`verifyJWT`, `requireRole`, `requireActiveStatus`, error handler), MongoDB connection manager, and environment config.
- **CORS & Production Readiness:** Configured with explicit allowed origin(s) for the deployed Next.js frontend, proper HTTP status codes, and no unhandled `404`/`504`/CORS failures.

**Decision Rationale:** A feature-based modular Express.js structure aligns directly with the assignment's "modular pattern" requirement and isolates each domain's routes, validation, and database operations.

---

## 4. Database Architecture (MongoDB)

- **Ownership:** Only the Express.js backend connects to MongoDB using credentials stored in server environment variables (`MONGODB_URI`).
- **Core Collections:**
  - `users` (managed/extended alongside Better Auth's MongoDB Adapter): `name`, `email` (unique, immutable), `avatar` (ImageBB URL), `bloodGroup`, `district`, `upazila`, `role` (`donor`/`user`, `volunteer`, `admin`), `status` (`active`, `blocked`), timestamps.
  - `session` / `account` (Better Auth collections via MongoDB Adapter).
  - `donation_requests`: `requesterName`, `requesterEmail`, `requesterId`, `recipientName`, `recipientDistrict`, `recipientUpazila`, `hospitalName`, `fullAddress`, `bloodGroup`, `donationDate`, `donationTime`, `requestMessage`, `status` (`pending`, `inprogress`, `done`, `canceled`), `donorInfo` (`name`, `email`, `donorId` — populated when `inprogress`), timestamps.
  - `fundings`: `userId`, `userName`, `userEmail`, `amount`, `stripePaymentId`, `fundingDate`, timestamps.
- **Indexing Strategy:** Indexes on `users.email`, `users.status`, `users(bloodGroup, district, upazila)` (for Donor Search), `donation_requests.status`, and `donation_requests.requesterId`.

---

## 5. Authentication Architecture (Better Auth)

- **Hosting:** Better Auth is hosted directly inside the **Express.js backend** (mounted as an Express handler, per the official Better Auth Express integration) rather than in Next.js API routes. This ensures the Next.js frontend never connects to MongoDB directly.
- **Shared Database via MongoDB Adapter:** Express.js connects to a single **MongoDB** database shared by Better Auth (via the **Better Auth MongoDB Adapter** for `user`, `session`, `account`, `jwks`, etc.) and RedLink application collections (`donation_requests`, `fundings`).
- **Conceptual Separation (Session vs. API JWT):**
  - **Session Authentication:** Better Auth manages user login, registration, and browser session state via HTTP-only session cookies.
  - **API JWT Authentication:** Stateless JWTs are used exclusively to authorize requests to protected Express.js API endpoints, keeping session lifecycle and API authorization conceptually separate.
- **Assignment Auth Constraints:**
  - Email + password registration (default role `donor`/`user`, default status `active`) and login.
  - Email verification, forgot/reset password, and social login are **disabled/omitted** per assignment rules.
  - Browser reloads on private routes preserve the authenticated session without redirecting to login.

---

## 6. Frontend-to-Backend Communication

- **Protocol:** RESTful JSON over HTTPS between Next.js (client/server components) and Express.js.
- **Credentials & Headers:**
  - Auth requests include cookies (`credentials: 'include'`) for Better Auth session management.
  - Protected API requests include `Authorization: Bearer <jwt>` (and/or session cookie) for JWT verification.
- **Error Handling:** Standardized JSON error responses (`401 Unauthorized`, `403 Forbidden`, `400 Bad Request`, `404 Not Found`, `500 Internal Server Error`) consumed cleanly by the Next.js UI.

---

## 7. JWT Verification Strategy for Express APIs

- **Purpose (Challenge Requirement 10):** Protect all private Express.js APIs with stateless JWT verification using the official **Better Auth JWT Plugin** (preferred over a custom session-to-JWT exchange endpoint).
- **How Next.js Obtains and Sends the JWT:**
  1. After authenticating via Better Auth (session cookie established), the Next.js frontend requests a signed JWT from Better Auth's JWT plugin endpoint (e.g., `/api/auth/token` or the `set-auth-jwt` response header).
  2. The frontend attaches the token to protected Express API requests using the `Authorization: Bearer <jwt>` header.
- **How Express Verifies the JWT:**
  1. Express `verifyJWT` middleware extracts the Bearer token from `Authorization`.
  2. It verifies the JWT signature and claims against Better Auth's **JWKS endpoint** (e.g., `/api/auth/jwks`) using standard asymmetric key verification (with key caching), rather than a shared symmetric secret.
  3. On success, `req.user` (`id`, `email`, `role`, `status`) is attached to the request; missing, expired, or invalid tokens are rejected with `401 Unauthorized`.

---

## 8. Role-Based Access Control (Admin, Donor, Volunteer)

- **Middleware Chain on Protected Routes:** `verifyJWT` -> `requireRole([...allowedRoles])` -> (where applicable) `requireActiveStatus` / ownership check.
- **Enforcement Rules:**
  - **Donor (`donor` / `user`):** Can create requests (only if `status === 'active'`), manage only own requests, confirm donations on `pending` requests, view/edit own profile (excluding `email`), and give funds.
  - **Volunteer (`volunteer`):** Can view Admin/Volunteer dashboard stats and view/filter all donation requests, but is strictly restricted on `/api/donation-requests/all` to **status updates only** (`403 Forbidden` on edit/delete/user-management endpoints).
  - **Admin (`admin`):** Full access to `/api/users` (list, filter, block/unblock, promote to volunteer/admin) and `/api/donation-requests/all` (view, filter, edit, delete, status update).

---

## 9. Overall System Request Flow

```text
[User Browser / Next.js (App Router + Shadcn UI)]
        │
        ├── Public Pages (/, /donation-requests, /search, /chatbot)
        │       └── GET /api/... (Public Express Endpoints)
        │
        ├── Auth (/login, /register)
        │       └── POST /api/auth/* (Better Auth on Express.js) ──> [MongoDB]
        │       └── Issues Session + JWT
        │
        └── Private Pages (/dashboard/*, /donation-requests/:id, /funding)
                └── Request + Authorization: Bearer <JWT>
                        │
                        ▼
                [Express.js API Gateway]
                        ├── 1. verifyJWT (401 if invalid)
                        ├── 2. requireRole / requireActiveStatus (403 if unauthorized)
                        ├── 3. Controller -> Service (Business Rules)
                        └── 4. MongoDB / Stripe API / AI Provider
```

---

## 10. Open Questions (Unresolved Technical Decisions)

1. **Cross-Domain Deployment, CORS & Cookie Configuration:** If Next.js and Express.js are deployed on different domains in production, cross-origin CORS (`credentials: true`, explicit allowed origins) and cookie attributes (`SameSite=None; Secure`) for Better Auth session cookies still need review and finalization.
2. **Stripe Integration Mode:** Confirm whether to use **Stripe Checkout** (hosted redirect) or **Stripe Elements** (embedded modal form) for the Funding page.
3. **AI Chatbot Provider:** Select the specific LLM API provider (e.g., OpenAI, Gemini) and whether the chatbot is stateless per session or persisted.
4. **Phase 1 Open Questions Carryover:** Unresolved product rules from Phase 1 (Volunteer personal request creation, blocked user access to profile/donate/funding, self-donation prevention, Contact Us form persistence) must be confirmed before implementing the corresponding Express.js services.
