# Data Validation Rules — RedLink

> **Phase 5:** Data & Type Modeling  
> **Scope:** Input validation, domain constraints, ownership rules, and duplicate/error handling

---

## 1. User & Authentication Validation

- **Required Registration Fields:** `name`, `email`, `password`, `confirm_password`, `image` (valid URL from ImageBB), `bloodGroup`, `district`, `upazila`.
- **Email:** Valid email format, normalized lowercase, unique in `user`. **Immutable** on `PATCH /api/users/me` (updates attempting to change `email` are ignored/rejected).
- **Password:** Non-empty string meeting Better Auth minimum length; `password === confirm_password` validated on registration.
- **Blood Group:** Must be one of `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`.
- **Location:** `district` and `upazila` must be non-empty strings matching the Bangladesh Geocode dataset.
- **Role & Status:** `role` (`donor` | `volunteer` | `admin`) defaults to `"donor"`; `status` (`active` | `blocked`) defaults to `"active"`. Only Admins can modify `role` or `status`.

---

## 2. Donation Request Validation

- **Required Fields:** `recipientName`, `recipientDistrict`, `recipientUpazila`, `hospitalName`, `fullAddress`, `bloodGroup`, `donationDate`, `donationTime`, `requestMessage`.
- **Read-Only / Server-Derived Fields:** `requesterId`, `requesterName`, `requesterEmail` are derived from `req.user`; `status` is forced to `"pending"` on creation.
- **Donation Date & Time:** `donationDate` must be a valid date (`YYYY-MM-DD`); `donationTime` must be a valid time (`HH:mm`).
- **Ownership & Status Constraints:**
  - `blocked` users cannot create donation requests (`403 Forbidden`).
  - Only `pending` requests can be edited or deleted by their owner (`requesterId === req.user.id`) or Admin (`400` if not `pending`).
  - Requesters cannot donate to their own request (`requesterId === req.user.id` rejected).
  - Donors can transition own `inprogress` requests to `done` or `canceled` only.

---

## 3. Funding & Payment Validation

- **Amount:** Must be a **positive safe integer** (`Number.isSafeInteger(amount) && amount > 0`) in the currency's smallest unit (e.g., cents).
- **Currency:** Must be a supported 3-letter ISO 4217 code (e.g., `"usd"`).
- **Payment Status Transitions:** Must follow valid Stripe lifecycle (`pending` -> `processing` -> `succeeded` | `failed` | `canceled`; `succeeded` -> `refunded`).
- **Webhook Verification & Idempotency:**
  - Only **verified Stripe webhook events** (`stripe-signature` verified with `STRIPE_WEBHOOK_SECRET`) can mark a payment `succeeded` and create a `fundings` record.
  - Duplicate webhook events are prevented by unique indexes on `payments.providerSessionId`, `payments.providerPaymentIntentId` (sparse), and `fundings.stripePaymentId` (sparse).
- **Access Control:** Users can only access their own `payments` records; Admin access follows RBAC rules.
