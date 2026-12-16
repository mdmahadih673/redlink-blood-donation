# Database Design — RedLink

> **Phase 5:** Data & Type Modeling  
> **Database:** MongoDB (shared by Better Auth and RedLink application collections)  
> **Source of Truth:** `docs/architecture/DATABASE_SCHEMA.md` & `docs/requirements/*`

---

## 1. Collection Overview

| Collection | Managed By | Purpose |
| :--- | :--- | :--- |
| `user` | Better Auth (MongoDB Adapter) + App `additionalFields` | User identity, profile, role, account status |
| `session`, `account`, `jwks` | Better Auth (MongoDB Adapter & JWT Plugin) | Sessions, hashed credentials, JWKS signing keys |
| `donation_requests` | RedLink Application | Blood donation requests & lifecycle |
| `fundings` | RedLink Application | Confirmed organizational funding records |
| `payments` | RedLink Application | Stripe payment lifecycle & webhook idempotency |

---

## 2. Better Auth-Managed Collections

### 2.1 `user`
- **Better Auth Managed Fields:** `_id` (`ObjectId`), `name` (`string`), `email` (`string`, unique, immutable), `emailVerified` (`boolean`), `image` (`string` — ImageBB URL), `createdAt` (`Date`), `updatedAt` (`Date`).
- **Application `additionalFields`:**
  - `bloodGroup`: `BloodGroup` (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`), required.
  - `district`: `string`, required (Bangladesh Geocode).
  - `upazila`: `string`, required (Bangladesh Geocode).
  - `role`: `UserRole` (`"donor"` | `"volunteer"` | `"admin"`), required, default `"donor"`.
  - `status`: `UserStatus` (`"active"` | `"blocked"`), required, default `"active"`.

*(Note: `session`, `account`, and `jwks` are managed internally by Better Auth and are not duplicated by application collections.)*

---

## 3. Application-Managed Collections

### 3.1 `donation_requests`
| Field | Type | Required | Default | Rules / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `_id` | `ObjectId` | Yes | Auto | Primary key |
| `requesterId` | `ObjectId` | Yes | — | Ref `user._id` (must be `active`) |
| `requesterName` | `string` | Yes | — | Snapshot from logged-in user |
| `requesterEmail` | `string` | Yes | — | Snapshot from logged-in user |
| `recipientName` | `string` | Yes | — | Non-empty |
| `recipientDistrict` | `string` | Yes | — | Bangladesh Geocode |
| `recipientUpazila` | `string` | Yes | — | Bangladesh Geocode |
| `hospitalName` | `string` | Yes | — | Non-empty |
| `fullAddress` | `string` | Yes | — | Non-empty |
| `bloodGroup` | `BloodGroup` | Yes | — | Enum of 8 blood groups |
| `donationDate` | `string` | Yes | — | Valid date (`YYYY-MM-DD`) |
| `donationTime` | `string` | Yes | — | Valid time (`HH:mm`) |
| `requestMessage` | `string` | Yes | — | Non-empty |
| `status` | `DonationRequestStatus` | Yes | `"pending"` | `pending` \| `inprogress` \| `done` \| `canceled` |
| `donorId` | `ObjectId \| null` | No | `null` | Ref `user._id` when `inprogress` |
| `donorName` | `string \| null` | No | `null` | Snapshot when `inprogress` |
| `donorEmail` | `string \| null` | No | `null` | Snapshot when `inprogress` |
| `createdAt` | `Date` | Yes | `now()` | Auto-set |
| `updatedAt` | `Date` | Yes | `now()` | Auto-updated |

**Example Document (`donation_requests`):**
```json
{
  "_id": "665f1a2b3c4d5e6f7a8b9c01",
  "requesterId": "665f1a2b3c4d5e6f7a8b9c00",
  "requesterName": "Ayesha Rahman",
  "requesterEmail": "ayesha@example.com",
  "recipientName": "Karim Uddin",
  "recipientDistrict": "Dhaka",
  "recipientUpazila": "Dhanmondi",
  "hospitalName": "Dhaka Medical College Hospital",
  "fullAddress": "Zahir Raihan Rd, Dhaka",
  "bloodGroup": "O+",
  "donationDate": "2026-12-20",
  "donationTime": "14:30",
  "requestMessage": "Urgent surgery requirement.",
  "status": "pending",
  "donorId": null,
  "donorName": null,
  "donorEmail": null,
  "createdAt": "2026-12-16T10:00:00.000Z",
  "updatedAt": "2026-12-16T10:00:00.000Z"
}
```

### 3.2 `fundings`
A `fundings` record is treated as successful **only after verified Stripe payment confirmation** via `payments`.

| Field | Type | Required | Default | Rules / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `_id` | `ObjectId` | Yes | Auto | Primary key |
| `userId` | `ObjectId` | Yes | — | Ref `user._id` |
| `userName` | `string` | Yes | — | Snapshot of donor's `name` |
| `amount` | `number` | Yes | — | Positive safe integer in smallest currency unit |
| `currency` | `string` | Yes | — | ISO 4217 code (e.g., `"usd"`) |
| `stripePaymentId` | `string \| null` | No | `null` | Unique sparse index |
| `fundingDate` | `Date` | Yes | `now()` | Confirmed payment timestamp |
| `createdAt` | `Date` | Yes | `now()` | Auto-set |

**Example Document (`fundings`):**
```json
{
  "_id": "665f1a2b3c4d5e6f7a8b9d01",
  "userId": "665f1a2b3c4d5e6f7a8b9c00",
  "userName": "Ayesha Rahman",
  "amount": 500,
  "currency": "usd",
  "stripePaymentId": "pi_3Pxyz1234567890",
  "fundingDate": "2026-12-16T10:05:00.000Z",
  "createdAt": "2026-12-16T10:05:00.000Z"
}
```

### 3.3 `payments`
Tracks Stripe payment intents/sessions, webhook signature verification, and idempotency. **Never store card numbers, CVC, or sensitive payment credentials.**

| Field | Type | Required | Default | Rules / Notes |
| :--- | :--- | :---: | :--- | :--- |
| `_id` | `ObjectId` | Yes | Auto | Primary key |
| `userId` | `ObjectId` | Yes | — | Ref `user._id` |
| `fundingId` | `ObjectId \| null` | No | `null` | Ref `fundings._id` (linked on `succeeded`) |
| `amount` | `number` | Yes | — | Positive safe integer in smallest currency unit |
| `currency` | `string` | Yes | — | ISO 4217 code |
| `provider` | `"stripe"` | Yes | `"stripe"` | Payment provider |
| `providerSessionId` | `string` | Yes | — | Unique Stripe Session/Checkout ID |
| `providerPaymentIntentId` | `string \| null` | No | `null` | Sparse unique Stripe PaymentIntent ID |
| `status` | `PaymentStatus` | Yes | `"pending"` | `pending` \| `processing` \| `succeeded` \| `failed` \| `canceled` \| `refunded` |
| `createdAt` | `Date` | Yes | `now()` | Auto-set |
| `updatedAt` | `Date` | Yes | `now()` | Auto-updated |

**Example Document (`payments`):**
```json
{
  "_id": "665f1a2b3c4d5e6f7a8b9e01",
  "userId": "665f1a2b3c4d5e6f7a8b9c00",
  "fundingId": "665f1a2b3c4d5e6f7a8b9d01",
  "amount": 500,
  "currency": "usd",
  "provider": "stripe",
  "providerSessionId": "cs_test_a1b2c3d4e5",
  "providerPaymentIntentId": "pi_3Pxyz1234567890",
  "status": "succeeded",
  "createdAt": "2026-12-16T10:04:00.000Z",
  "updatedAt": "2026-12-16T10:05:00.000Z"
}
```

---

## 4. MongoDB Indexes

| Collection | Index | Options | Purpose |
| :--- | :--- | :--- | :--- |
| `user` | `{ email: 1 }` | `unique: true` | Login lookup & uniqueness |
| `user` | `{ status: 1 }` | — | Admin `/dashboard/all-users` filter |
| `user` | `{ bloodGroup: 1, district: 1, upazila: 1, status: 1 }` | — | Public Donor Search (Challenge) |
| `donation_requests` | `{ status: 1, createdAt: -1 }` | — | Public pending list & Admin/Volunteer filter |
| `donation_requests` | `{ requesterId: 1, status: 1, createdAt: -1 }` | — | Donor Home & My Requests |
| `fundings` | `{ fundingDate: -1 }` | — | Chronological Funding table |
| `fundings` | `{ stripePaymentId: 1 }` | `unique: true, sparse: true` | Prevent duplicate funding records |
| `payments` | `{ providerSessionId: 1 }` | `unique: true` | Prevent duplicate Stripe sessions |
| `payments` | `{ providerPaymentIntentId: 1 }` | `unique: true, sparse: true` | Webhook idempotency |
| `payments` | `{ userId: 1 }`, `{ fundingId: 1 }`, `{ status: 1 }` | — | User payment history & status queries |
