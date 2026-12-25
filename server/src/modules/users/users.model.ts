import { ObjectId } from "mongodb";
import { z } from "zod";
import db from "../../config/db.js";

export type UserRole = "donor" | "volunteer" | "admin";

export type UserStatus = "active" | "blocked";

export type BloodGroup =
  "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";

export interface User {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: UserRole;
  status: UserStatus;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  lastDonationDate: Date | null;
  medicalHistory: string | null;
  donationAvailability: boolean;
  temporaryDeferralUntil: Date | null;
  emergencyContact: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export const userSchema = db.collection<User>("users");

export const donorSearchQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]).optional(),
  district: z.string().trim().min(1).max(100).optional(),
  upazila: z.string().trim().min(1).max(100).optional(),
  donationAvailability: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const publicDonorIdSchema = z.string().trim().min(1).max(100);

export const usersQuerySchema = z.object({
  status: z.enum(["active", "blocked"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type DonorSearchQuery = z.infer<typeof donorSearchQuerySchema>;
export type UsersQuery = z.infer<typeof usersQuerySchema>;

export const updateOwnProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    image: z
      .string()
      .url()
      .max(2048)
      .refine((value) => value.startsWith("https://"), {
        message: "Avatar image must be an HTTPS URL",
      })
      .nullable()
      .optional(),
    bloodGroup: z
      .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
      .optional(),
    district: z.string().trim().min(1).max(100).optional(),
    upazila: z.string().trim().min(1).max(100).optional(),
    lastDonationDate: z.preprocess(
      (value) =>
        value === null || value === undefined
          ? value
          : typeof value === "string"
            ? new Date(value)
            : value,
      z.date().nullable().optional(),
    ),
    medicalHistory: z.string().trim().max(5000).nullable().optional(),
    donationAvailability: z.boolean().optional(),
    temporaryDeferralUntil: z.preprocess(
      (value) =>
        value === null || value === undefined
          ? value
          : typeof value === "string"
            ? new Date(value)
            : value,
      z.date().nullable().optional(),
    ),
    emergencyContact: z.string().trim().max(100).nullable().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one profile field must be provided",
  });

export type UpdateOwnProfile = z.infer<typeof updateOwnProfileSchema>;

export function addCalendarMonths(date: Date, months: number): Date {
  const result = new Date(date);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0,
  ).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}
