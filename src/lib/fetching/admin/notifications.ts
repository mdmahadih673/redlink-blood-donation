import { requestApi } from "../core/request";

export function listAdminNotifications(init?: RequestInit) {
  return requestApi("/api/v1/admin/notifications?limit=8", init);
}

export function markAllAdminNotificationsRead() {
  return requestApi("/api/v1/admin/notifications/read-all", {
    method: "PATCH",
    credentials: "include",
  });
}

export function markAdminNotificationRead(id: string) {
  return requestApi(`/api/v1/admin/notifications/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
    credentials: "include",
  });
}

export function getAdminNotificationSettings(init?: RequestInit) {
  return requestApi("/api/v1/admin/notification-settings", init);
}

export function updateAdminNotificationSettings(body: unknown) {
  return requestApi("/api/v1/admin/notification-settings", {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
