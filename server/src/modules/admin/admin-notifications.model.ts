import { ObjectId } from "mongodb";
import { z } from "zod";
import db from "../../config/db.js";

export const adminNotifications = db.collection<AdminNotificationDocument>(
  "admin_notifications",
);
export const adminNotificationSettings =
  db.collection<AdminNotificationSettingsDocument>(
    "admin_notification_settings",
  );

export type AdminNotificationType =
  | "donation_request"
  | "payment"
  | "request_status"
  | "donation_confirmation"
  | "message";

export interface AdminNotificationDocument {
  _id?: ObjectId;
  adminId?: ObjectId;
  recipientId?: ObjectId;
  notificationKey: string;
  type: AdminNotificationType;
  title: string;
  message: string;
  href: string;
  readAt: Date | null;
  createdAt: Date;
}

export interface AdminNotificationSettingsDocument {
  adminId: ObjectId;
  donationRequestAlerts: boolean;
  paymentActivitySummaries: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const adminNotificationsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(30).default(10),
});

export const adminNotificationIdSchema = z.object({
  id: z.string().refine(ObjectId.isValid, "Invalid notification ID"),
});

export const updateAdminNotificationSettingsSchema = z
  .object({
    donationRequestAlerts: z.boolean(),
    paymentActivitySummaries: z.boolean(),
  })
  .strict();
