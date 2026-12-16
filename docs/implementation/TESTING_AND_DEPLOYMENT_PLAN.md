# Testing & Deployment Plan — RedLink

> **Phase 4:** Development Planning & Implementation  
> **Inputs:** `docs/requirements/ACCEPTANCE_CRITERIA.md`, `NON_FUNCTIONAL_REQUIREMENTS.md`, `docs/architecture/*`

---

## 1. Testing Strategy

- **Unit & Service Tests:** Validate business rules (status transitions, `blocked` user rejection, self-donation prevention, `pending`-only edit/delete, `email` immutability).
- **Integration & API Security Tests:**
  - Verify `verifyJWT` rejects missing/expired/tampered JWTs with `401 Unauthorized`.
  - Verify `requireRole` enforces Donor, Volunteer (`403` on edit/delete/user-management), and Admin permissions.
  - Verify `POST /api/fundings/webhook` validates `stripe-signature` and handles duplicate `stripePaymentId` idempotently.
- **End-to-End (E2E) & Responsive Tests:**
  - Test all user flows across **mobile (`< 768px`)**, **tablet**, and **desktop** viewports.
  - Verify browser reload on every public and private route throws no 404/runtime error and **never** redirects logged-in users to `/login`.

---

## 2. Environment Variable Management

- **`server/.env`:** `PORT`, `MONGODB_URI`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CLIENT_ORIGIN`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `AI_API_KEY`.
- **`client/.env.local`:** `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_IMAGEBB_API_KEY` (if client-uploaded), `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.
- **Rule:** Never commit `.env` files; maintain `.env.example` in both repositories.

---

## 3. Deployment Sequence & Production Verification

1. **Database:** Provision MongoDB Atlas cluster and configure network access + `MONGODB_URI`.
2. **Backend (`server/`):** Deploy Express.js to production host with all server env vars; configure CORS (`credentials: true`, `origin: <FRONTEND_LIVE_URL>`) and `SameSite=None; Secure` cookies if cross-domain.
3. **Stripe Webhook:** Register production `/api/fundings/webhook` endpoint in Stripe Dashboard and set `STRIPE_WEBHOOK_SECRET`.
4. **Frontend (`client/`):** Deploy Next.js to production host with `NEXT_PUBLIC_API_URL` pointing to the live Express.js URL.
5. **Production Smoke Test:**
   - Verify `/` loads with zero console, CORS, `404`, or `504` errors.
   - Verify login, JWT issuance, private route reload, Donor/Volunteer/Admin dashboards, Stripe test funding, and AI chatbot on the live URL.

---

## 4. Assignment Submission Checklist

- [ ] **Client Commits:** >= 20 meaningful commits with descriptive messages.
- [ ] **Server Commits:** >= 12 meaningful commits with descriptive messages.
- [ ] **README.md:** Updated in both repos with project name, purpose, live URL, key features, and npm packages used.
- [ ] **Admin Seeded:** Test Admin account seeded in MongoDB and verified on live site.
- [ ] **Deliverables Ready:** Admin email, Admin password, Front-end Live Site Link, Client GitHub Repo Link, Server GitHub Repo Link.
