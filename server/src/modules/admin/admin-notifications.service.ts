import { MongoServerError, ObjectId } from "mongodb";
import { userSchema } from "../users/users.model.js";
import {
  adminNotificationSettings,
  adminNotifications,
  type AdminNotificationDocument,
  type AdminNotificationType,
  type AdminNotificationSettingsDocument,
} from "./admin-notifications.model.js";

const DEFAULT_SETTINGS = {
  donationRequestAlerts: true,
  paymentActivitySummaries: true,
};

let indexesReady: Promise<void> | null = null;

async function ensureNotificationIndexes() {
  if (!indexesReady) {
    indexesReady = Promise.all([
      adminNotifications.createIndex(
        { notificationKey: 1 },
        { unique: true, name: "admin_notifications_event_admin_uidx" },
      ),
      adminNotifications.createIndex(
        { adminId: 1, readAt: 1, createdAt: -1 },
        { name: "admin_notifications_admin_read_created_idx" },
      ),
      adminNotificationSettings.createIndex(
        { adminId: 1 },
        { unique: true, name: "admin_notification_settings_admin_uidx" },
      ),
    ])
      .then(() => undefined)
      .catch((error: unknown) => {
        indexesReady = null;
        throw error;
      });
  }
  await indexesReady;
}

function toAdminId(userId: string) {
  return ObjectId.isValid(userId) ? new ObjectId(userId) : null;
}

function toNotificationResponse(
  notification: AdminNotificationDocument & { _id: ObjectId },
) {
  return {
    id: notification._id.toString(),
    type: notification.type,
    title: notification.title,
    message: notification.message,
    href: notification.href,
    readAt: notification.readAt,
    createdAt: notification.createdAt,
  };
}

export async function listAdminNotifications(userId: string, limit: number) {
  const adminId = toAdminId(userId);
  if (!adminId) throw new Error("Invalid Admin user ID");
  await ensureNotificationIndexes();

  const [items, unreadCount] = await Promise.all([
    adminNotifications
      .find({ adminId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray(),
    adminNotifications.countDocuments({ adminId, readAt: null }),
  ]);

  return {
    notifications: items.map(toNotificationResponse),
    unreadCount,
  };
}

export async function markAdminNotificationRead(userId: string, id: string) {
  const adminId = toAdminId(userId);
  if (!adminId) throw new Error("Invalid Admin user ID");
  await ensureNotificationIndexes();

  const _id = new ObjectId(id);
  const result = await adminNotifications.updateOne(
    { _id, adminId, readAt: null },
    { $set: { readAt: new Date() } },
  );
  if (result.matchedCount > 0) return true;
  return Boolean(await adminNotifications.findOne({ _id, adminId }));
}

export async function markAllAdminNotificationsRead(userId: string) {
  const adminId = toAdminId(userId);
  if (!adminId) throw new Error("Invalid Admin user ID");
  await ensureNotificationIndexes();
  const result = await adminNotifications.updateMany(
    { adminId, readAt: null },
    { $set: { readAt: new Date() } },
  );
  return result.modifiedCount;
}

export async function getAdminNotificationSettings(userId: string) {
  const adminId = toAdminId(userId);
  if (!adminId) throw new Error("Invalid Admin user ID");
  await ensureNotificationIndexes();
  const settings = await adminNotificationSettings.findOne({ adminId });
  return {
    ...DEFAULT_SETTINGS,
    ...(settings
      ? {
          donationRequestAlerts: settings.donationRequestAlerts,
          paymentActivitySummaries: settings.paymentActivitySummaries,
        }
      : {}),
  };
}

export async function saveAdminNotificationSettings(
  userId: string,
  settings: typeof DEFAULT_SETTINGS,
) {
  const adminId = toAdminId(userId);
  if (!adminId) throw new Error("Invalid Admin user ID");
  await ensureNotificationIndexes();
  const now = new Date();
  await adminNotificationSettings.updateOne(
    { adminId },
    {
      $set: { ...settings, updatedAt: now },
      $setOnInsert: { adminId, createdAt: now },
    },
    { upsert: true },
  );
  return getAdminNotificationSettings(userId);
}

interface NotificationEvent {
  eventKey: string;
  type: AdminNotificationType;
  title: string;
  message: string;
  href: string;
  setting: keyof typeof DEFAULT_SETTINGS;
  createdAt?: Date;
}

async function createAdminNotifications(event: NotificationEvent) {
  await ensureNotificationIndexes();
  const admins = await userSchema
    .find({ role: "admin", status: "active" })
    .project({ _id: 1 })
    .toArray();
  if (admins.length === 0) return;

  const ids = admins.map((admin) => admin._id);
  const settings = await adminNotificationSettings
    .find({ adminId: { $in: ids } })
    .toArray();
  const byAdminId = new Map(
    settings.map((item: AdminNotificationSettingsDocument) => [
      item.adminId.toString(),
      item,
    ]),
  );

  await Promise.all(
    admins.map(async (admin) => {
      const preference = byAdminId.get(admin._id.toString());
      if (preference && !preference[event.setting]) return;

      const notification: AdminNotificationDocument = {
        adminId: admin._id,
        notificationKey: `${event.eventKey}:${admin._id.toString()}`,
        type: event.type,
        title: event.title,
        message: event.message,
        href: event.href,
        readAt: null,
        createdAt: event.createdAt ?? new Date(),
      };
      try {
        await adminNotifications.updateOne(
          { notificationKey: notification.notificationKey },
          { $setOnInsert: notification },
          { upsert: true },
        );
      } catch (error) {
        if (!(error instanceof MongoServerError) || error.code !== 11000) {
          throw error;
        }
      }
    }),
  );
}

export async function notifyAdminsOfDonationRequest(input: {
  requestId: string;
  recipientName: string;
  bloodGroup: string;
  createdAt: Date;
}) {
  await createAdminNotifications({
    eventKey: `donation-request:${input.requestId}`,
    type: "donation_request",
    title: "New donation request",
    message: `${input.recipientName} needs ${input.bloodGroup} blood.`,
    href: "/admin/donation-requests",
    setting: "donationRequestAlerts",
    createdAt: input.createdAt,
  });
}

export async function notifyAdminsOfPaymentActivity(input: {
  paymentId: string;
  userName: string;
  amount: number;
  currency: string;
  status: "succeeded" | "failed" | "canceled";
  createdAt?: Date;
}) {
  const amount = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: input.currency.toUpperCase(),
  }).format(input.amount / 100);
  const statusLabel =
    input.status === "succeeded"
      ? "succeeded"
      : input.status === "failed"
        ? "failed"
        : "was canceled";
  await createAdminNotifications({
    eventKey: `payment:${input.paymentId}:${input.status}`,
    type: "payment",
    title: `Payment ${input.status === "canceled" ? "canceled" : input.status}`,
    message: `${input.userName}’s ${amount} contribution ${statusLabel}.`,
    href: "/admin/payments",
    setting: "paymentActivitySummaries",
    createdAt: input.createdAt,
  });
}
