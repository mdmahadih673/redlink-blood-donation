import { type ObjectId } from "mongodb";
import { z } from "zod";
import db from "../../config/db.js";

export type PaymentStatus =
  "pending" | "processing" | "succeeded" | "failed" | "canceled" | "refunded";

export interface PaymentDocument {
  _id: ObjectId;
  userId: ObjectId;
  userName: string;
  requestId: string;
  fundingId?: ObjectId;
  amount: number;
  currency: "usd";
  provider: "stripe";
  providerSessionId?: string;
  providerPaymentIntentId?: string;
  status: PaymentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface FundingDocument {
  _id: ObjectId;
  userId: ObjectId;
  userName: string;
  amount: number;
  currency: "usd";
  stripePaymentId: string;
  fundingDate: Date;
  createdAt: Date;
}

export const payments = db.collection<PaymentDocument>("payments");
export const fundings = db.collection<FundingDocument>("fundings");

export const createFundingSchema = z
  .object({
    amount: z.number().int().min(100).max(1_000_000),
    currency: z.literal("usd"),
    requestId: z.string().uuid(),
  })
  .strict();

export const fundingPageSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  mine: z.enum(["true", "false"]).optional(),
});
