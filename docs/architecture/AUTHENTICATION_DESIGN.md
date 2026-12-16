# Authentication Design — RedLink

> **Phase 2:** System Planning & Architecture Design  
> **Stack:** Better Auth (Express.js) + MongoDB Adapter + JWT Plugin + Next.js App Router  
> **Inputs:** `docs/requirements/*` and `docs/architecture/ARCHITECTURE_DECISIONS.md`

---

## 1. Core Architecture

- **Backend-Hosted Better Auth:** Better Auth is mounted inside the **Express.js** server (`/api/auth/*`) using the official Express integration. The Next.js frontend never connects to MongoDB directly.
- **MongoDB Adapter:** Better Auth shares the application's MongoDB database, managing `user` (extended with `image`, `bloodGroup`, `district`, `upazila`, `role`, `status`), `session`, `account`, and `jwks` collections.
- **Conceptual Separation:**
  - **Session Authentication:** HTTP-only session cookies manage browser login state and route reloads.
  - **API JWT Authentication:** Stateless Bearer JWTs issued by the **Better Auth JWT Plugin** authorize protected Express.js API calls.

---

## 2. Registration & Login Flows

### 2.1 Registration (`POST /api/auth/sign-up/email`)
- **Fields:** `name`, `email`, `password`, `image` (ImageBB URL), `bloodGroup`, `district`, `upazila`.
- **Defaults Enforced Server-Side:** `role: "donor"`, `status: "active"`.
- **Assignment Exclusions:** Email verification, forgot/reset password, and social login are **disabled**.

### 2.2 Login (`POST /api/auth/sign-in/email`)
- Authenticates `email` + `password` against Better Auth's `account` collection.
- Sets an HTTP-only session cookie on the response.

---

## 3. JWT Issuance & JWKS Verification

1. **Issuance:** Once authenticated via Better Auth session, the Next.js frontend obtains a signed JWT from Better Auth's JWT Plugin endpoint (`GET /api/auth/token` or `set-auth-jwt` header).
2. **Transmission:** Next.js attaches `Authorization: Bearer <jwt>` to all protected Express.js API requests.
3. **Verification:** Express `verifyJWT` middleware validates the token signature and expiration against Better Auth's **JWKS endpoint** (`GET /api/auth/jwks`) with key caching, then attaches `req.user` (`id`, `email`, `role`, `status`). Invalid/missing tokens return `401 Unauthorized`.

---

## 4. Next.js Authentication & Reload Handling

- **Better Auth Client:** `client/src/lib/auth-client.ts` points to the Express.js backend (`credentials: "include"`).
- **Private Route Protection:** Private pages (`/dashboard/*`, `/donation-requests/[id]`, `/funding`) wait for session resolution before rendering or redirecting—preventing logged-in users from being redirected to `/login` on browser reload.
- **Logout (`POST /api/auth/sign-out`):** Clears the Better Auth session cookie and discards any cached client-side JWT, then redirects to `/` or `/login`.

---

## 5. Security Considerations

- **No Client DB Access:** MongoDB credentials (`MONGODB_URI`) exist only in Express.js environment variables.
- **Immutable Email:** `email` cannot be modified via profile updates (`PATCH /api/users/me`).
- **Cross-Domain Deployment (Open Decision):** If Next.js and Express.js are hosted on different domains, Express CORS (`credentials: true`, explicit origin) and Better Auth cookie attributes (`SameSite=None; Secure`) must be configured together.
