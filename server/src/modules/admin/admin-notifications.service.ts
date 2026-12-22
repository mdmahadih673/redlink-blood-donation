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
      adminNotifications.createIndex(
        { recipientId: 1, readAt: 1, createdAt: -1 },
        { name: "user_notifications_recipient_read_created_idx" },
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

export async function listRecipientNotifications(userId: string, limit: number) {
  const recipientId = toAdminId(userId);
  if (!recipientId) throw new Error("Invalid notification recipient ID");
  await ensureNotificationIndexes();
  const filter = { recipientId };
  const [items, unreadCount] = await Promise.all([
    adminNotifications.find(filter).sort({ createdAt: -1 }).limit(limit).toArray(),
    adminNotifications.countDocuments({ ...filter, readAt: null }),
  ]);
  return { notifications: items.map(toNotificationResponse), unreadCount };
}

export async function markRecipientNotificationRead(userId: string, id: string) {
  const recipientId = toAdminId(userId);
  if (!recipientId) throw new Error("Invalid notification recipient ID");
  await ensureNotificationIndexes();
  const _id = new ObjectId(id);
  const result = await adminNotifications.updateOne(
    { _id, recipientId, readAt: null },
    { $set: { readAt: new Date() } },
  );
  if (result.matchedCount > 0) return true;
  return Boolean(await adminNotifications.findOne({ _id, recipientId }));
}

export async function markAllRecipientNotificationsRead(userId: string) {
  const recipientId = toAdminId(userId);
  if (!recipientId) throw new Error("Invalid notification recipient ID");
  await ensureNotificationIndexes();
  const result = await adminNotifications.updateMany(
    { recipientId, readAt: null },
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

async function createRecipientNotification(input: {
  recipientId: ObjectId;
  eventKey: string;
  type: AdminNotificationType;
  title: string;
  message: string;
  href: string;
  createdAt?: Date;
}) {
  const notification: AdminNotificationDocument = {
    recipientId: input.recipientId,
    notificationKey: `${input.eventKey}:${input.recipientId.toString()}`,
    type: input.type,
    title: input.title,
    message: input.message,
    href: input.href,
    readAt: null,
    createdAt: input.createdAt ?? new Date(),
  };
  try {
    await adminNotifications.updateOne(
      { notificationKey: notification.notificationKey },
      { $setOnInsert: notification },
      { upsert: true },
    );
  } catch (error) {
    if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
  }
}

export async function notifyUserOfDonationRequestStatus(input: {
  recipientId: string;
  requestId: string;
  status: string;
  updatedAt: Date;
}) {
  if (!ObjectId.isValid(input.recipientId)) return;
  const recipientId = new ObjectId(input.recipientId);
  const recipient = await userSchema.findOne({ _id: recipientId, role: "donor", status: "active" });
  if (!recipient) return;
  const label = input.status === "inprogress" ? "in progress" : input.status;
  await createRecipientNotification({
    recipientId,
    eventKey: `request-status:${input.requestId}:${input.status}:${input.updatedAt.getTime()}`,
    type: "request_status",
    title: "Your donation request was updated",
    message: `Your request status is now ${label}.`,
    href: "/dashboard/my-donation-requests",
    createdAt: input.updatedAt,
  });
}

export async function notifyDonorOfDonationConfirmation(input: {
  recipientId: string;
  requestId: string;
  donorName: string;
  recipientName: string;
  createdAt: Date;
}) {
  if (!ObjectId.isValid(input.recipientId)) return;
  const recipientId = new ObjectId(input.recipientId);
  const recipient = await userSchema.findOne({ _id: recipientId, role: "donor", status: "active" });
  if (!recipient) return;
  await createRecipientNotification({
    recipientId,
    eventKey: `donation-confirmation:${input.requestId}`,
    type: "donation_confirmation",
    title: "A donor confirmed your request",
    message: `${input.donorName} confirmed they can donate for ${input.recipientName}.`,
    href: "/dashboard/my-donation-requests",
    createdAt: input.createdAt,
  });
}

export async function notifyVolunteersOfRequest(input: {
  requestId: string;
  title: string;
  message: string;
  href: string;
  eventKey: string;
  createdAt: Date;
  excludeUserId?: string;
}) {
  await ensureNotificationIndexes();
  const volunteers = await userSchema
    .find({ role: "volunteer", status: "active" }, { projection: { _id: 1 } })
    .toArray();
  await Promise.all(volunteers
    .filter((volunteer) => volunteer._id.toString() !== input.excludeUserId)
    .map((volunteer) => createRecipientNotification({
      recipientId: volunteer._id,
      eventKey: input.eventKey,
      type: "request_status",
      title: input.title,
      message: input.message,
      href: input.href,
      createdAt: input.createdAt,
    })));
}

export async function notifyDonorOrVolunteerOfMessage(input: {
  recipientId: ObjectId;
  messageId: string;
  conversationId: string;
  createdAt: Date;
}) {
  const recipient = await userSchema.findOne({
    _id: input.recipientId,
    role: { $in: ["donor", "volunteer"] },
    status: "active",
  });
  if (!recipient) return;
  await createRecipientNotification({
    recipientId: input.recipientId,
    eventKey: `message:${input.messageId}`,
    type: "message",
    title: "New message",
    message: "You received a new RedLink message.",
    href: `/dashboard/messages?conversation=${encodeURIComponent(input.conversationId)}`,
    createdAt: input.createdAt,
  });
}
