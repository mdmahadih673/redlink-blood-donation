export const DEFAULT_ADMIN_NOTIFICATION_SETTINGS = Object.freeze({
  donationRequestAlerts: true,
  paymentActivitySummaries: true,
});

/** @param {unknown} value */
export function normalizeAdminNotificationSettings(value) {
  const settings = value && typeof value === "object" ? value : {};
  return {
    donationRequestAlerts:
      typeof settings.donationRequestAlerts === "boolean"
        ? settings.donationRequestAlerts
        : DEFAULT_ADMIN_NOTIFICATION_SETTINGS.donationRequestAlerts,
    paymentActivitySummaries:
      typeof settings.paymentActivitySummaries === "boolean"
        ? settings.paymentActivitySummaries
        : DEFAULT_ADMIN_NOTIFICATION_SETTINGS.paymentActivitySummaries,
  };
}

/** @param {{ donationRequestAlerts: boolean, paymentActivitySummaries: boolean }} settings */
export function serializeAdminNotificationSettings(settings) {
  return JSON.stringify(normalizeAdminNotificationSettings(settings));
}
