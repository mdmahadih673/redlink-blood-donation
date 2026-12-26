import { requestApi } from "../core/request";

export function getUserNotifications(init?: RequestInit) {
  return requestApi("/api/v1/notifications?limit=8", init);
}

export function markAllUserNotificationsRead() {
  return requestApi("/api/v1/notifications/read-all", {
    method: "PATCH",
    credentials: "include",
  });
}

export function markUserNotificationRead(id: string) {
  return requestApi(`/api/v1/notifications/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
    credentials: "include",
  });
}
