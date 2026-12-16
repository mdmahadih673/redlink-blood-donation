# Implementation Plan — RedLink

> **Phase 4:** Development Planning & Implementation  
> **Single Source of Truth:** `docs/requirements/*`, `docs/architecture/*`, `docs/design/*`

---

## 1. Overall Implementation Strategy

- **Dual-Repository Workflow:** Develop `server/` (Express.js + TypeScript) and `client/` (Next.js App Router + TypeScript + Shadcn UI) as separate repositories, targeting at least **12 meaningful server commits** and **20 meaningful client commits**.
- **Backend-First Vertical Slices:** Build and verify each backend module (`auth`, `users`, `donation-requests`, `funding`, `chatbot`) before wiring its corresponding Next.js pages.
- **Scope Discipline:** Implement all **Mandatory** and **Challenge** features first; treat **Optional** features (Framer Motion/AOS animations, PDF export of search results, Admin analytics charts) as post-MVP enhancements.

---

## 2. Recommended Implementation Order & Dependencies

1. **Repo & Config Setup:** Initialize `server/` and `client/` TypeScript projects, `.env.example`, and `README.md` skeletons.
2. **Backend Foundation & MongoDB:** Set up Express.js app, MongoDB connection, indexes, and centralized error handler.
3. **Better Auth + JWT + RBAC:** Mount Better Auth (`/api/auth/*`) with MongoDB Adapter & JWT Plugin; implement `verifyJWT` (JWKS), `requireRole`, and `requireActiveStatus`.
4. **Frontend Foundation & Auth:** Configure Shadcn UI, `DESIGN_SYSTEM.md` tokens, Better Auth client, `/login`, `/register` (ImageBB + Bangladesh Geocode), and reload-safe private route guards.
5. **Donation Requests & Dashboards:** Implement donation request CRUD, `pending` -> `inprogress` -> `done`/`canceled` transitions, Donor/Admin/Volunteer dashboards, and `/dashboard/all-users`.
6. **Public Pages & Donor Search (Challenge):** Build `/`, `/donation-requests`, `/donation-requests/[id]`, `/search`, and stateless `/api/contact`.
7. **Funding & Stripe Webhook:** Implement Stripe PaymentIntent creation, `/api/fundings/webhook` signature verification + duplicate protection, `/funding` table, and Total Funding stat card.
8. **AI Chatbot (Challenge) & Optional Polish:** Implement `/api/chatbot` + floating `ChatbotWidget`, then optional tasks if time permits.

---

## 3. Integration & Alignment Rules

- **Frontend-to-Backend:** Next.js communicates exclusively with Express.js via REST JSON (`credentials: "include"` for Better Auth cookies + `Authorization: Bearer <jwt>` for protected APIs). Next.js never accesses MongoDB directly.
- **Documentation Alignment:** All route paths, field names, status enums, and RBAC rules must match `DATABASE_SCHEMA.md`, `API_DESIGN.md`, `AUTHENTICATION_DESIGN.md`, and `RBAC_DESIGN.md` verbatim.
- **Security:** Never commit `.env` files; validate all inputs server-side; enforce `email` immutability, `blocked` user restrictions, and self-donation prevention.
