# Database Schema Design — RedLink

> **Phase 2 — Step 3:** Database Schema Design  
> **Database:** MongoDB (shared by Better Auth and RedLink application collections)  
> **Inputs:** `docs/requirements/*` and `docs/architecture/*`

---

## 1. Collection Ownership Overview

| Collection | Managed By | Purpose |
| :--- | :--- | :--- |
| `user` | Better Auth (MongoDB Adapter) + App `additionalFields` | Core user identity, profile, role, and account status |
| `session` | Better Auth (MongoDB Adapter) | Active browser/device sessions |
| `account` | Better Auth (MongoDB Adapter) | Credential (email/password) auth records |
| `jwks` | Better Auth (JWT Plugin) | Asymmetric signing keys for JWT verification |
| `donation_requests` | RedLink Application | Blood donation requests and lifecycle state |
| `fundings` | RedLink Application | Stripe funding/donation records |

---

## 2. Better Auth-Managed Collections

Better Auth manages these collections automatically via its **MongoDB Adapter** and **JWT Plugin**. Application code should read/update `user` through Better Auth or controlled service methods, and must **not** manually mutate `session`, `account`, or `jwks`.

### 2.1 `user` (Core + RedLink Profile Fields)
Better Auth's base `user` fields (`_id`, `name`, `email`, `emailVerified`, `image`, `createdAt`, `updatedAt`) are extended with RedLink's required registration/profile fields:

| Field | Data Type | Required | Validation Rules | Default | Relationship |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `_id` | `ObjectId` | Yes | Auto-generated | — | Referenced by `donation_requests`, `fundings`, `session`, `account` |
| `name` | `String` | Yes | Non-empty trimmed string | — | — |
| `email` | `String` | Yes | Valid email format, unique, **immutable** after creation | — | — |
| `image` (avatar) | `String` | Yes | Valid URL (ImageBB) | — | — |
| `bloodGroup` | `String` | Yes | Enum: `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-` | — | — |
| `district` | `String` | Yes | Valid district from Bangladesh Geocode | — | — |
| `upazila` | `String` | Yes | Valid upazila from Bangladesh Geocode | — | — |
| `role` | `String` | Yes | Enum: `donor`, `volunteer`, `admin` | `"donor"` | Controls RBAC |
| `status` | `String` | Yes | Enum: `active`, `blocked` | `"active"` | Controls request creation |
| `createdAt` | `Date` | Yes | Auto-set | `now()` | — |
| `updatedAt` | `Date` | Yes | Auto-updated | `now()` | — |

### 2.2 `session`, `account`, and `jwks` (Better Auth Internal)
- **`session`**: Stores `userId` (ref `user._id`), `token`, `expiresAt`, `ipAddress`, `userAgent`, `createdAt`, `updatedAt`.
- **`account`**: Stores `userId` (ref `user._id`), `accountId`, `providerId` (`"credential"`), `password` (hashed), `createdAt`, `updatedAt`.
- **`jwks`**: Stores `publicKey`, `privateKey`, `createdAt` used by the Better Auth JWT Plugin to sign JWTs and expose `/api/auth/jwks`.

---

## 3. Application-Managed Collections

### 3.1 `donation_requests`

| Field | Data Type | Required | Validation Rules | Default | Relationship |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `_id` | `ObjectId` | Yes | Auto-generated | — | — |
| `requesterId` | `ObjectId` | Yes | Must reference an existing `active` `user._id` | — | References `user._id` |
| `requesterName` | `String` | Yes | Snapshot of logged-in user's `name` (read-only in form) | — | — |
| `requesterEmail` | `String` | Yes | Snapshot of logged-in user's `email` (read-only in form) | — | — |
| `recipientName` | `String` | Yes | Non-empty string | — | — |
| `recipientDistrict` | `String` | Yes | Valid district from Bangladesh Geocode | — | — |
| `recipientUpazila` | `String` | Yes | Valid upazila from Bangladesh Geocode | — | — |
| `hospitalName` | `String` | Yes | Non-empty string | — | — |
| `fullAddress` | `String` | Yes | Non-empty string | — | — |
| `bloodGroup` | `String` | Yes | Enum: `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-` | — | — |
| `donationDate` | `String` / `Date` | Yes | Valid date | — | — |
| `donationTime` | `String` | Yes | Valid time string | — | — |
| `requestMessage` | `String` | Yes | Non-empty detailed reason | — | — |
| `status` | `String` | Yes | Enum: `pending`, `inprogress`, `done`, `canceled` | `"pending"` | — |
| `donorId` | `ObjectId` | No | Set when status transitions to `inprogress` | `null` | References `user._id` |
| `donorName` | `String` | No | Snapshot of confirming donor's `name` | `null` | — |
| `donorEmail` | `String` | No | Snapshot of confirming donor's `email` | `null` | — |
| `createdAt` | `Date` | Yes | Auto-set | `now()` | — |
| `updatedAt` | `Date` | Yes | Auto-updated | `now()` | — |

### 3.2 `fundings`

| Field | Data Type | Required | Validation Rules | Default | Relationship |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `_id` | `ObjectId` | Yes | Auto-generated | — | — |
| `userId` | `ObjectId` | Yes | Must reference an existing `user._id` | — | References `user._id` |
| `userName` | `String` | Yes | Snapshot of funding user's `name` | — | — |
| `amount` | `Number` (Integer) | Yes | Positive integer (`> 0`) in the currency's smallest unit (e.g., cents) | — | — |
| `currency` | `String` | Yes | Valid lowercase/uppercase 3-letter ISO 4217 currency code (e.g., `"usd"`) | — | — |
| `stripePaymentId` | `String` | No | Unique Stripe PaymentIntent / Session ID when present | `null` | — |
| `fundingDate` | `Date` | Yes | Timestamp of confirmed payment | `now()` | — |
| `createdAt` | `Date` | Yes | Auto-set | `now()` | — |

---

## 4. Recommended Indexes

| Collection | Index | Reason |
| :--- | :--- | :--- |
| `user` | `{ email: 1 }` (unique) | Fast login lookup and enforces email uniqueness. |
| `user` | `{ status: 1 }` | Supports Admin `/dashboard/all-users` filtering (`active` / `blocked`). |
| `user` | `{ bloodGroup: 1, district: 1, upazila: 1, status: 1 }` | Optimizes Public Donor Search (Challenge) queries. |
| `donation_requests` | `{ status: 1, createdAt: -1 }` | Speeds up Public Pending Requests and Admin/Volunteer status filtering. |
| `donation_requests` | `{ requesterId: 1, status: 1, createdAt: -1 }` | Optimizes Donor Dashboard Home (3 recent) and My Donation Requests with status filter & pagination. |
| `fundings` | `{ fundingDate: -1 }` | Orders Funding table chronologically. |
| `fundings` | `{ stripePaymentId: 1 }` (unique, sparse) | Prevents duplicate funding records while avoiding conflicts if `stripePaymentId` is absent. |

---

## 5. Key Data & Lifecycle Decisions

### 5.1 Donation Request Status Lifecycle
- Created with `status: "pending"` (no status field in creation form).
- `pending` -> `inprogress`: Triggered when an authenticated user confirms donation on the Details page.
- `inprogress` -> `done` or `canceled`: Triggered by the **Done** or **Cancel** buttons (visible only while `inprogress`).

### 5.2 User Role & Account Status Handling
- New registrations default to `role: "donor"` and `status: "active"`.
- Initial `admin` accounts are promoted directly in MongoDB; Admins can subsequently promote `donor` -> `volunteer` or `donor`/`volunteer` -> `admin`, and toggle `status` between `active` and `blocked`.
- `blocked` users are rejected when attempting to create a donation request.

### 5.3 Donor Information: Reference vs. Snapshot
- **Hybrid Approach (Recommended):** Store **both** `donorId` (reference to `user._id`) and `donorName` / `donorEmail` (snapshots) on `donation_requests` when a donation is confirmed (`inprogress`).
- **Reason:** Snapshots allow tables and details pages to display donor info immediately without extra `$lookup` joins, while `donorId` preserves relational integrity.

### 5.4 Contact Us Form (MVP Scope)
- No `contacts` collection is created for the current MVP; database persistence for the Contact Us form is not required by the assignment.

---

## 6. Open Questions

None — all Phase 2 Step 3 database schema decisions have been resolved.
