import { type ObjectId } from "mongodb";
import { z } from "zod";
import db from "../../config/db.js";

export interface FundingDocument {
  _id: ObjectId;
  userId: ObjectId;
  userName: string;
  amount: number;
  currency: "usd";
  stripePaymentId: string;
  purpose?: string;
  fundingDate: Date;
  createdAt: Date;
}

export const fundings = db.collection<FundingDocument>("fundings");

export const createFundingSchema = z
  .object({
    amount: z.number().int().min(100).max(1_000_000),
    currency: z.literal("usd"),
    requestId: z.string().uuid(),
    purpose: z.enum([
      "General Donation",
      "Emergency Blood Support",
      "Patient Assistance",
      "Medical Supplies",
      "Awareness and Education",
    ]).default("General Donation"),
  })
  .strict();

export const fundingPageSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  mine: z.enum(["true", "false"]).optional(),
});

export const fundingIdSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid funding ID."),
});
