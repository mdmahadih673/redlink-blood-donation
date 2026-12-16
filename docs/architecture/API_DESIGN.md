# REST API Design — RedLink

> **Phase 2 — Step 4:** Backend API Design  
> **Base URL Prefix:** `/api`  
> **Inputs:** `docs/requirements/*` and `docs/architecture/*`

---

## 1. Conventions & Cross-Cutting Standards

### 1.1 Middleware Execution Order (Protected Routes)
1. **`verifyJWT`**: Extracts `Authorization: Bearer <jwt>`, verifies signature against Better Auth's JWKS endpoint (`/api/auth/jwks`), and attaches `req.user` (`id`, `email`, `role`, `status`). Returns `401 Unauthorized` if missing/invalid.
2. **`requireRole([...roles])`**: Checks `req.user.role` against allowed roles (`donor`, `volunteer`, `admin`). Returns `403 Forbidden` if unauthorized.
3. **`requireActiveStatus`**: Applied to restricted actions (e.g., creating donation requests); returns `403 Forbidden` if `req.user.status === "blocked"`.
4. **Ownership Check (Controller/Service)**: For Donor-scoped actions, verifies `donation_request.requesterId === req.user.id`.

### 1.2 Consistent Error Response Format
```json
{
  "success": false,
  "message": "Human-readable error summary",
  "errors": [
    { "field": "bloodGroup", "message": "Invalid blood group" }
  ]
}
```
- `400 Bad Request`: Validation or invalid state transition error.
- `401 Unauthorized`: Missing, expired, or invalid JWT / session.
- `403 Forbidden`: Insufficient role, blocked user, or non-owner access.
- `404 Not Found`: Resource does not exist.
- `409 Conflict`: Duplicate record (e.g., duplicate `stripePaymentId`).

### 1.3 Pagination & Filtering Conventions
- **Query Params:** `?page=1&limit=10&status=pending`
- **Paginated Response:**
```json
{
  "success": true,
  "data": [],
  "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 }
}
```

---

## 2. Authentication Endpoints (Better Auth)

Hosted inside Express.js via Better Auth's Express integration + MongoDB Adapter + JWT Plugin.

| Method & Path | Access | Purpose | Notes |
| :--- | :--- | :--- | :--- |
| `ALL /api/auth/*` | Public / Session | Better Auth core routes (sign-up, sign-in, sign-out, get-session) | Registration sets `role: "donor"`, `status: "active"`. Email verification, password reset, and social login are disabled. |
| `GET /api/auth/token` | Authenticated (Session) | Issues a signed JWT for the active Better Auth session | Used by Next.js to obtain the Bearer JWT for Express API calls. |
| `GET /api/auth/jwks` | Public (Internal/Server) | Exposes public JWKS keys | Used by `verifyJWT` middleware to verify JWT signatures. |

---

## 3. User Profile, Management & Donor Search

| Method & Path | Access | Purpose | Request Fields | Expected Response & Rules |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/users/me` | Authenticated | Fetch logged-in user's profile | — | `200 OK` with `name`, `email`, `image`, `bloodGroup`, `district`, `upazila`, `role`, `status`. |
| `PATCH /api/users/me` | Authenticated | Update own profile | `name`, `image`, `bloodGroup`, `district`, `upazila` (all optional) | `200 OK` with updated profile. **`email`, `role`, `status` are ignored/rejected** if sent. |
| `GET /api/users/search` | Public (Challenge) | Search donors by blood group & location | Query: `bloodGroup`, `district`, `upazila` | `200 OK` with matching `active` donors (public fields only: `name`, `bloodGroup`, `district`, `upazila`, `image`). Returns `400` if required search params are missing. |
| `GET /api/users` | Admin | List all users with status filter & optional pagination | Query: `status` (`active` \| `blocked`), `page`, `limit` | `200 OK` with paginated user rows (`image`, `email`, `name`, `role`, `status`). |
| `PATCH /api/users/:id/status` | Admin | Block or unblock a user | `{ "status": "active" \| "blocked" }` | `200 OK` with updated user. |
| `PATCH /api/users/:id/role` | Admin | Promote user to `volunteer` or `admin` | `{ "role": "volunteer" \| "admin" }` | `200 OK` with updated user. |

---

## 4. Donation Requests & Dashboard Stats

| Method & Path | Access | Purpose | Request Fields | Expected Response & Rules |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/donation-requests/public` | Public | List all `pending` requests | Query: `page`, `limit` | `200 OK` with `pending` requests (`recipientName`, `recipientDistrict`, `recipientUpazila`, `bloodGroup`, `donationDate`, `donationTime`). |
| `GET /api/donation-requests/my` | Authenticated (Donor) | List logged-in user's own requests | Query: `status`, `page`, `limit` | `200 OK` with requester's requests (supports `limit=3` for Dashboard Home). |
| `GET /api/donation-requests/all` | Admin, Volunteer | List all users' requests | Query: `status`, `page`, `limit` | `200 OK` with all requests. |
| `GET /api/donation-requests/stats` | Admin, Volunteer | Dashboard overview statistics | — | `200 OK` with `totalUsers`, `totalDonationRequests`, `totalFunding` (Challenge). |
| `GET /api/donation-requests/:id` | Authenticated | Get full details of a single request | — | `200 OK` with all request fields + `donorInfo` (when `inprogress`). |
| `POST /api/donation-requests` | Authenticated (`active` status) | Create a new donation request | `recipientName`, `recipientDistrict`, `recipientUpazila`, `hospitalName`, `fullAddress`, `bloodGroup`, `donationDate`, `donationTime`, `requestMessage` | `201 Created`. `requesterName`/`requesterEmail`/`requesterId` are derived from `req.user`. `status` is forced to `"pending"`. Blocked users receive `403`. |
| `PATCH /api/donation-requests/:id` | Owner (Donor) or Admin | Edit donation request details | Editable request fields | `200 OK`. Only `pending` requests can be edited (`400` otherwise). Volunteers receive `403 Forbidden`. |
| `DELETE /api/donation-requests/:id` | Owner (Donor) or Admin | Delete a donation request | — | `200 OK`. Only `pending` requests can be deleted (`400` otherwise). Volunteers receive `403 Forbidden`. |
| `POST /api/donation-requests/:id/donate` | Authenticated | Confirm donation on a `pending` request | — (donor `name`/`email` derived from `req.user`) | `200 OK`. Rejects self-donation (`requesterId === req.user.id`). Atomically updates `status` from `pending` -> `inprogress` and sets `donorId`, `donorName`, `donorEmail`. Returns `400` if not `pending`. |
| `PATCH /api/donation-requests/:id/status` | Owner (Donor), Volunteer, or Admin | Update donation status | `{ "status": "done" \| "canceled" \| ... }` | `200 OK`. Donors can only transition own `inprogress` -> `done` \| `canceled`. **Proposed Decision for Volunteers:** Allow `inprogress` -> `done` \| `canceled` (and optionally `pending` -> `canceled`), since the assignment states Volunteers can "update the donation status only" without specifying exact transitions. |

---

## 5. Funding & Stripe Payment Verification

| Method & Path | Access | Purpose | Request Fields | Expected Response & Rules |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/fundings` | Authenticated | List all funding contributions | Query: `page`, `limit` | `200 OK` with `userName`, `amount`, `currency`, `fundingDate`. |
| `POST /api/fundings/create-payment-intent` | Authenticated | Create a Stripe PaymentIntent | `{ "amount": 500, "currency": "usd" }` | `200 OK` with `clientSecret`. Validates `amount` is a positive integer in smallest currency unit. |
| `POST /api/fundings/webhook` | Public (Stripe-Signed) | Confirm Stripe payment via Webhook and record funding | Raw Stripe event payload + `stripe-signature` header | `200 OK`. Verifies `stripe-signature` using `STRIPE_WEBHOOK_SECRET`; on `payment_intent.succeeded`, inserts into `fundings` with `amount` (smallest unit) and `currency`. Duplicate events are prevented by the unique sparse `stripePaymentId` index (idempotent `200`). |

---

## 6. Contact Form & AI Chatbot (Challenge)

| Method & Path | Access | Purpose | Request Fields | Expected Response & Rules |
| :--- | :--- | :--- | :--- | :--- |
| `POST /api/contact` | Public | Handle Contact Us form submission without DB persistence or email integration (MVP) | `name`, `email`, `message` | `200 OK` after input validation (no MongoDB write, no email sent). |
| `POST /api/chatbot` | Public (Challenge) | AI-Powered Blood Donation Chatbot | `{ "message": "..." }` | `200 OK` with `{ "reply": "..." }`. Answers general blood donation questions (eligibility, preparation, process, aftercare) and includes a healthcare professional consultation disclaimer. |

---

## 7. Open Questions

1. **Volunteer Status Transitions (Proposed Decision Above):** The assignment specifies that Volunteers can "update the donation status only" without listing exact allowed transitions; confirm the proposed `inprogress` -> `done` | `canceled` (and optional `pending` -> `canceled`) rule before implementation.
