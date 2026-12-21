import { ObjectId } from "mongodb";
import { z } from "zod";
import type { BloodGroup } from "../users/users.model.js";

export const DONATION_REQUEST_STATUSES = [
  "pending",
  "inprogress",
  "done",
  "canceled",
] as const;
export type DonationRequestStatus = (typeof DONATION_REQUEST_STATUSES)[number];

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

export interface DonationRequestDocument {
  requesterId: ObjectId | string;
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
  donorId: ObjectId | string | null;
  donorName: string | null;
  donorEmail: string | null;
  donorPhone: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const donationRequestFields = {
  recipientName: z.string().trim().min(1, "Patient name is required").max(100),
  recipientDistrict: z.string().trim().min(1, "District is required").max(100),
  recipientUpazila: z.string().trim().min(1, "Upazila is required").max(100),
  hospitalName: z.string().trim().min(1, "Hospital name is required").max(150),
  fullAddress: z.string().trim().min(1, "Full address is required").max(500),
  bloodGroup: z.enum(BLOOD_GROUPS),
  donationDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Donation date must use YYYY-MM-DD")
    .refine((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
      );
    }, "Donation date must be a valid calendar date"),
  donationTime: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Donation time must use HH:mm"),
  requestMessage: z
    .string()
    .trim()
    .min(1, "Request message is required")
    .max(2000),
};

export const createDonationRequestSchema = z
  .object(donationRequestFields)
  .strict();
export const updateDonationRequestSchema = z
  .object(donationRequestFields)
  .partial()
  .strict()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    {
      message: "At least one editable request field must be provided",
    },
  );

export const donationRequestsQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  status: z.enum(DONATION_REQUEST_STATUSES).optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const publicDonationRequestsQuerySchema = donationRequestsQuerySchema.pick({
  search: true,
  bloodGroup: true,
  page: true,
  limit: true,
});

export const donationRequestIdSchema = z.object({
  id: z
    .string()
    .trim()
    .refine((value) => ObjectId.isValid(value), {
      message: "Invalid donation request ID",
    }),
});

export const updateDonationRequestStatusSchema = z
  .object({
    status: z.enum(DONATION_REQUEST_STATUSES),
  })
  .strict();

export const confirmDonationSchema = z.object({
  donorPhone: z
    .string()
    .trim()
    .regex(/^(?:\+?88)?01[3-9]\d{8}$/, "Enter a valid Bangladesh mobile number"),
  sharePhone: z.boolean().refine((value) => value, "Consent to share the phone number is required"),
}).strict();

export const isValidDonationRequestTransition = (
  current: DonationRequestStatus,
  next: DonationRequestStatus,
): boolean =>
  (current === "pending" && next === "inprogress") ||
  (current === "inprogress" && (next === "done" || next === "canceled"));

export type CreateDonationRequestInput = z.infer<
  typeof createDonationRequestSchema
>;
export type UpdateDonationRequestInput = z.infer<
  typeof updateDonationRequestSchema
>;
export type DonationRequestsQuery = z.infer<typeof donationRequestsQuerySchema>;

export interface DonationRequestResponse {
  id: string;
  requesterId: string;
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
  donorId: string | null;
  donorName: string | null;
  donorEmail: string | null;
  donorPhone: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type PublicDonationRequest = Pick<DonationRequestResponse,
  "id" | "recipientName" | "recipientDistrict" | "recipientUpazila" |
  "bloodGroup" | "donationDate" | "donationTime" | "status"
>;
