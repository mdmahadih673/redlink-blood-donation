# Development Milestones — RedLink

> **Phase 4:** Development Planning & Implementation  
> **Commit Targets:** >= 12 meaningful commits (`server/`) | >= 20 meaningful commits (`client/`)

---

## Milestone 1: Repository & Project Setup
- **Goal:** Initialize separate `server/` and `client/` repositories with TypeScript, linting, `.env.example`, and `README.md`.
- **Dependencies:** None.
- **Completion Criteria:** Both repos compile/run locally with clean git history.
- **Testing:** Verify `tsc --noEmit` passes in both repos.

## Milestone 2: Backend Foundation & MongoDB
- **Goal:** Set up Express.js modular structure (`app.ts`, `server.ts`, `config/db.ts`, `shared/middlewares/errorHandler.ts`) and create MongoDB indexes.
- **Dependencies:** Milestone 1.
- **Completion Criteria:** Server starts, connects to MongoDB, and returns standardized JSON errors.
- **Testing:** Health-check endpoint returns `200 OK`; DB connection failure is handled gracefully.

## Milestone 3: Better Auth & JWT Integration
- **Goal:** Configure Better Auth (`/api/auth/*`) with MongoDB Adapter + JWT Plugin, `verifyJWT` (JWKS), `requireRole`, and `requireActiveStatus`.
- **Dependencies:** Milestone 2.
- **Completion Criteria:** Sign-up sets `role: "donor"`, `status: "active"`; `/api/auth/token` issues JWT; `verifyJWT` rejects invalid tokens with `401`.
- **Testing:** Test registration, login, JWKS verification, `401` on missing/bad JWT, and `403` on wrong role/blocked status.

## Milestone 4: Frontend Foundation & Authentication
- **Goal:** Set up Shadcn UI, `DESIGN_SYSTEM.md` theme, `Navbar`, `Footer` (with X logo), `/login`, `/register` (ImageBB + Bangladesh Geocode), and reload-safe private route guards.
- **Dependencies:** Milestone 3.
- **Completion Criteria:** Users can register, log in, log out, and reload private routes without redirecting to `/login`.
- **Testing:** Verify ImageBB upload, cascading district/upazila selects, and session persistence on browser reload.

## Milestone 5: Donor Search (Challenge) & Public Home
- **Goal:** Build `/` (Banner, Featured, Contact Us), `/search` (empty by default, blood group + district + upazila), and `GET /api/users/search` + `POST /api/contact`.
- **Dependencies:** Milestone 4.
- **Completion Criteria:** Search returns matching `active` donors; Contact form validates and returns `200 OK` without DB write.
- **Testing:** Verify empty default state on `/search` and accurate filtering.

## Milestone 6: Donation Request Management
- **Goal:** Implement `donation_requests` backend module and frontend pages (`/donation-requests`, `/donation-requests/[id]`, `/dashboard/create-donation-request`, `/dashboard/my-donation-requests`).
- **Dependencies:** Milestone 4.
- **Completion Criteria:** Full lifecycle (`pending` -> `inprogress` -> `done`/`canceled`), self-donation blocked, `blocked` users cannot create, `pending`-only edit/delete.
- **Testing:** Test all status transitions, ownership checks, confirmation dialogs, and pagination (Challenge).

## Milestone 7: Admin, Donor & Volunteer Dashboards
- **Goal:** Implement `/dashboard` (role-aware Home + stats), `/dashboard/profile` (Edit/Save with immutable `email`), `/dashboard/all-users`, and `/dashboard/all-blood-donation-request`.
- **Dependencies:** Milestone 6.
- **Completion Criteria:** Admin can block/unblock and promote users; Volunteer is restricted to view/filter and status update only (`403` on edit/delete).
- **Testing:** Verify RBAC matrix across all 3 roles and `email` immutability on profile save.

## Milestone 8: Funding & Stripe Integration
- **Goal:** Implement `POST /api/fundings/create-payment-intent`, `POST /api/fundings/webhook` (signature verification + duplicate protection), `/funding` table, and Total Funding stat card (Challenge).
- **Dependencies:** Milestone 7.
- **Completion Criteria:** Stripe test payments succeed, webhook records `amount` (smallest unit) + `currency`, and Total Funding updates on Admin/Volunteer `/dashboard`.
- **Testing:** Test with Stripe CLI webhook forwarding and verify duplicate webhook events do not create duplicate records.

## Milestone 9: AI Chatbot (Challenge) & Optional Features
- **Goal:** Implement `POST /api/chatbot` and `ChatbotWidget` (eligibility, preparation, process, aftercare + medical disclaimer). Optionally add Framer Motion/AOS, PDF export, or Admin charts.
- **Dependencies:** Milestone 4.
- **Completion Criteria:** Chatbot returns relevant answers with medical disclaimer.
- **Testing:** Verify prompt/response behavior and mobile drawer responsiveness.

## Milestone 10: Testing, Deployment & Final Verification
- **Goal:** Deploy `client/` and `server/`, verify production CORS/JWT/cookies/reloads, finalize `README.md`s, and verify commit counts.
- **Dependencies:** Milestones 1–9.
- **Completion Criteria:** Live URL works with zero CORS/404/504 errors; all submission deliverables ready.
- **Testing:** Full end-to-end production smoke test (see `TESTING_AND_DEPLOYMENT_PLAN.md`).
