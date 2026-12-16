# Role-Based Access Control (RBAC) Design — RedLink

> **Phase 2:** System Planning & Architecture Design  
> **Roles:** `donor` (default), `volunteer`, `admin`  
> **Inputs:** `docs/requirements/USER_ROLES.md`, `BUSINESS_RULES.md`, and `API_DESIGN.md`

---

## 1. Role Permissions Summary

- **Donor (`donor`):** Default role on registration. Can manage own profile (excluding `email`), create donation requests (if `active`), manage own requests, confirm donations on others' `pending` requests, and give funds via Stripe.
- **Volunteer (`volunteer`):** Promoted by Admin. Shares Admin Dashboard Home statistics (`/dashboard`) and can view/filter all donation requests (`/dashboard/all-blood-donation-request`) and **update donation status only**. Strictly restricted from editing/deleting requests or managing users.
- **Admin (`admin`):** Initially set in MongoDB; can promote users to `volunteer` or `admin`, block/unblock users (`/dashboard/all-users`), and perform full CRUD/status management on all donation requests (`/dashboard/all-blood-donation-request`).

---

## 2. Middleware Responsibilities & Order

Protected Express.js routes execute middlewares in this order:
1. **`verifyJWT`**: Validates Bearer JWT against Better Auth JWKS; populates `req.user` (`id`, `email`, `role`, `status`). Returns `401` on failure.
2. **`requireRole([...allowedRoles])`**: Verifies `req.user.role` is in `allowedRoles`. Returns `403` on failure.
3. **`requireActiveStatus`**: Applied to `POST /api/donation-requests`; returns `403` if `req.user.status === "blocked"`.
4. **Ownership & State Checks (Service Layer):**
   - `PATCH` / `DELETE /api/donation-requests/:id`: Requires `req.user.role === "admin"` OR `requesterId === req.user.id`, AND `status === "pending"`.
   - `POST /api/donation-requests/:id/donate`: Rejects self-donation (`requesterId === req.user.id`) and non-`pending` requests.

---

## 3. Route & API Access Matrix

| Frontend Route / API Endpoint | Public | Donor (`active`) | Donor (`blocked`) | Volunteer | Admin |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `/`, `/donation-requests`, `/search`, `/chatbot` | Yes | Yes | Yes | Yes | Yes |
| `GET /api/donation-requests/public`, `GET /api/users/search`, `POST /api/chatbot`, `POST /api/contact` | Yes | Yes | Yes | Yes | Yes |
| `/dashboard/profile`, `GET/PATCH /api/users/me` | No | Yes | Yes* | Yes | Yes |
| `/donation-requests/[id]`, `GET /api/donation-requests/:id`, `POST .../donate` | No | Yes | Yes* | Yes | Yes |
| `/funding`, `GET /api/fundings`, `POST /api/fundings/create-payment-intent` | No | Yes | Yes* | Yes | Yes |
| `/dashboard/create-donation-request`, `POST /api/donation-requests` | No | Yes | **No (`403`)** | *Open Q* | *Open Q* |
| `/dashboard/my-donation-requests`, `GET /api/donation-requests/my` | No | Yes | Yes | *Open Q* | *Open Q* |
| `PATCH/DELETE /api/donation-requests/:id` (own `pending` only for Donor) | No | Yes | Yes* | **No (`403`)** | Yes (`pending`) |
| `PATCH /api/donation-requests/:id/status` | No | Own (`inprogress` -> `done`/`canceled`) | Own* | **Yes** | Yes |
| `/dashboard` (Stats), `GET /api/donation-requests/stats` | No | No | No | Yes | Yes |
| `/dashboard/all-blood-donation-request`, `GET /api/donation-requests/all` | No | No | No | Yes | Yes |
| `/dashboard/all-users`, `GET /api/users`, `PATCH /api/users/:id/status\|role` | No | No | No | No | Yes |

*\*Subject to Phase 1 Open Question regarding blocked user access beyond request creation.*
