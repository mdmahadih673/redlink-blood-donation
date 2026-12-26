import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import {
  DEFAULT_ADMIN_NOTIFICATION_SETTINGS,
  normalizeAdminNotificationSettings,
  serializeAdminNotificationSettings,
} from "../src/lib/admin-notification-settings.mjs";

test("admin settings retain only the supported notification preferences", async () => {
  const fetching = await readFile(new URL("../src/lib/fetching/admin/notifications.ts", import.meta.url), "utf8");
  const page = await readFile(new URL("../src/app/admin/settings/page.tsx", import.meta.url), "utf8");
  assert.match(fetching, /api\/v1\/admin\/notification-settings/);
  assert.doesNotMatch(page, /Reduce interface motion|Compact tables|Remember this device|Session expiry notice/);
});

test("notification preferences normalize missing or invalid values", () => {
  assert.deepEqual(normalizeAdminNotificationSettings({ donationRequestAlerts: false }), {
    donationRequestAlerts: false,
    paymentActivitySummaries: true,
  });
  assert.deepEqual(normalizeAdminNotificationSettings(null), DEFAULT_ADMIN_NOTIFICATION_SETTINGS);
});

test("notification save payload contains only supported booleans", () => {
  assert.deepEqual(
    JSON.parse(serializeAdminNotificationSettings({
      donationRequestAlerts: false,
      paymentActivitySummaries: true,
      reduceMotion: false,
    })),
    { donationRequestAlerts: false, paymentActivitySummaries: true },
  );
});
