import { requestApi } from "../core/request";

export function getAdminDashboard(init?: RequestInit) {
  return requestApi("/api/v1/admin/dashboard", init);
}

export function getAdminRequestTrends(period: string, init?: RequestInit) {
  return requestApi(`/api/v1/admin/dashboard/request-trends?period=${encodeURIComponent(period)}`, init);
}
