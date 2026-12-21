import type { ObjectId } from "mongodb";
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
  purpose?: string;
  provider: "stripe";
  providerSessionId?: string;
  providerPaymentIntentId?: string;
  status: PaymentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export const payments = db.collection<PaymentDocument>("payments");
