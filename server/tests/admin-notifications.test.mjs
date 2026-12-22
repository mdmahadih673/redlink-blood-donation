import test from "node:test";
import assert from "node:assert/strict";

process.env.MONGODB_URL ??= "mongodb://127.0.0.1:27017";
process.env.MONGODB_NAME ??= "redlink_notification_unit_test";

const {
  adminNotificationIdSchema,
  adminNotificationsQuerySchema,
  updateAdminNotificationSettingsSchema,
} = await import("../src/modules/admin/admin-notifications.model.ts");

test("notification list query defaults and bounds the limit", () => {
  assert.equal(adminNotificationsQuerySchema.parse({}).limit, 10);
  assert.equal(adminNotificationsQuerySchema.parse({ limit: "30" }).limit, 30);
  assert.equal(adminNotificationsQuerySchema.safeParse({ limit: 31 }).success, false);
});

test("notification IDs must be valid MongoDB ObjectIds", () => {
  assert.equal(
    adminNotificationIdSchema.safeParse({ id: "507f1f77bcf86cd799439011" }).success,
    true,
  );
  assert.equal(adminNotificationIdSchema.safeParse({ id: "invalid" }).success, false);
});

test("notification preferences accept only the supported booleans", () => {
  assert.equal(
    updateAdminNotificationSettingsSchema.safeParse({
      donationRequestAlerts: false,
      paymentActivitySummaries: true,
    }).success,
    true,
  );
  assert.equal(
    updateAdminNotificationSettingsSchema.safeParse({
      donationRequestAlerts: true,
      paymentActivitySummaries: true,
      role: "admin",
    }).success,
    false,
  );
});
