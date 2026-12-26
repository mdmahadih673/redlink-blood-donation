import { requestApi } from "../core/request";

export function getAdminPayments(query: string, init?: RequestInit) {
  return requestApi(`/api/v1/admin/payments?${query}`, init);
}

export function getAdminPayment(id: string, init?: RequestInit) {
  return requestApi(`/api/v1/admin/payments/${encodeURIComponent(id)}`, init);
}
