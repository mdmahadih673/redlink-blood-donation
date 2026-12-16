# TypeScript Types — RedLink

> **Phase 5:** Data & Type Modeling  
> **Rule:** Strict TypeScript (`no any`). MongoDB document types are separated from public API response DTOs.

---

## 1. Shared Enums & Unions

```ts
export type ObjectIdString = string;

export type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
export type UserRole = "donor" | "volunteer" | "admin";
export type UserStatus = "active" | "blocked";

export type DonationRequestStatus = "pending" | "inprogress" | "done" | "canceled";

export type PaymentProvider = "stripe";
export type PaymentStatus =
  | "pending"
  | "processing"
  | "succeeded"
  | "failed"
  | "canceled"
  | "refunded";
```

---

## 2. User Types

```ts
// MongoDB Document (Backend Internal)
export interface UserDocument {
  _id: ObjectIdString;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}

// Public / Authenticated API Response DTO
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  image: string;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  role: UserRole;
  status: UserStatus;
}

export interface UpdateProfileInput {
  name?: string;
  image?: string;
  bloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
}
```

---

## 3. Donation Request Types

```ts
// MongoDB Document (Backend Internal)
export interface DonationRequestDocument {
  _id: ObjectIdString;
  requesterId: ObjectIdString;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: DonationRequestStatus;
  donorId: ObjectIdString | null;
  donorName: string | null;
  donorEmail: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateDonationRequestInput {
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
}

export type UpdateDonationRequestInput = Partial<CreateDonationRequestInput>;

export interface DonationRequestResponse {
  id: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: DonationRequestStatus;
  donorName: string | null;
  donorEmail: string | null;
  createdAt: string;
}
```

---

## 4. Funding & Payment Types

```ts
// MongoDB Documents (Backend Internal)
export interface FundingDocument {
  _id: ObjectIdString;
  userId: ObjectIdString;
  userName: string;
  amount: number;
  currency: string;
  stripePaymentId: string | null;
  fundingDate: Date;
  createdAt: Date;
}

export interface PaymentDocument {
  _id: ObjectIdString;
  userId: ObjectIdString;
  fundingId: ObjectIdString | null;
  amount: number;
  currency: string;
  provider: PaymentProvider;
  providerSessionId: string;
  providerPaymentIntentId: string | null;
  status: PaymentStatus;
  createdAt: Date;
  updatedAt: Date;
}

// API DTOs (Internal Stripe IDs omitted from public responses)
export interface CreatePaymentInput {
  amount: number;
  currency: string;
}

export interface FundingResponse {
  id: string;
  userName: string;
  amount: number;
  currency: string;
  fundingDate: string;
}

export interface PaymentResponse {
  id: string;
  amount: number;
  currency: string;
  provider: PaymentProvider;
  status: PaymentStatus;
  createdAt: string;
}

// Internal Stripe Webhook Types
export interface StripeWebhookEventPayload {
  id: string;
  type: string;
  data: {
    object: {
      id: string;
      amount?: number;
      currency?: string;
      metadata?: Record<string, string>;
    };
  };
}
```

---

## 5. API Envelope & Pagination Types

```ts
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: Array<{ field: string; message: string }>;
}
```
