import { ObjectId } from "mongodb";
import { z } from "zod";
import type { BloodGroup, UserRole, UserStatus } from "../users/users.model.js";

export interface AdminDashboardStats {
  totalUsers: number;
  totalDonors: number;
  totalVolunteers: number;
  totalAdmins: number;
  activeUsers: number;
  blockedUsers: number;
  totalDonationRequests: number;
  pendingDonationRequests: number;
  completedDonations: number;
  totalFunding: number;
  totalSuccessfulPayments: number;
}

export interface AdminUserResponse {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
  status: UserStatus;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminUsersQueryParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  bloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
  page: number;
  limit: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedAdminUsers {
  users: AdminUserResponse[];
  pagination: PaginationMeta;
}

export interface UpdateUserStatusPayload {
  status: UserStatus;
}

export interface UpdateUserRolePayload {
  role: UserRole;
}

const USER_ROLES = ["donor", "volunteer", "admin"] as const;
const USER_STATUSES = ["active", "blocked"] as const;
const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export const objectIdParamSchema = z.object({
  id: z
    .string({ error: "User ID is required" })
    .trim()
    .refine((val) => ObjectId.isValid(val), {
      message: "Invalid MongoDB user ID",
    }),
});

export const adminUsersQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  role: z.enum(USER_ROLES).optional(),
  status: z.enum(USER_STATUSES).optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  district: z.string().trim().min(1).optional(),
  upazila: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(USER_STATUSES, {
    error: "Status must be either 'active' or 'blocked'",
  }),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(USER_ROLES, {
    error: "Role must be 'donor', 'volunteer', or 'admin'",
  }),
});

const DONATION_STATUSES = [
  "pending",
  "inprogress",
  "done",
  "canceled",
] as const;
export type AdminDonationRequestStatus = (typeof DONATION_STATUSES)[number];
const PAYMENT_STATUSES = [
  "pending",
  "processing",
  "succeeded",
  "failed",
  "canceled",
  "refunded",
] as const;

export const isValidDonationRequestTransition = (
  current: AdminDonationRequestStatus,
  next: AdminDonationRequestStatus,
): boolean =>
  (current === "pending" && next === "inprogress") ||
  (current === "inprogress" && (next === "done" || next === "canceled"));

export const adminDonationRequestsQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  status: z.enum(DONATION_STATUSES).optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  district: z.string().trim().min(1).optional(),
  upazila: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const adminPaymentsQuerySchema = z
  .object({
    search: z.string().trim().min(1).optional(),
    status: z.enum(PAYMENT_STATUSES).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  })
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    message: "Start date must be before end date",
    path: ["from"],
  });

export const updateDonationRequestStatusSchema = z
  .object({
    status: z.enum(DONATION_STATUSES),
  })
  .strict();
