import { requestApi } from "../core/request";

export function getAdminDonationRequests(query: string, init?: RequestInit) {
  return requestApi(`/api/v1/admin/donation-requests?${query}`, init);
}

export function getAdminDonationRequest(id: string, init?: RequestInit) {
  return requestApi(`/api/v1/admin/donation-requests/${encodeURIComponent(id)}`, init);
}

export function updateAdminDonationRequest(id: string, body: unknown) {
  return requestApi(`/api/v1/admin/donation-requests/${encodeURIComponent(id)}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function updateAdminDonationRequestStatus(id: string, status: string) {
  return requestApi(`/api/v1/admin/donation-requests/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}

export function deleteAdminDonationRequest(id: string) {
  return requestApi(`/api/v1/admin/donation-requests/${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "include",
  });
}

export function getManagedDonationRequests(volunteer: boolean, query: string, init?: RequestInit) {
  const prefix = volunteer ? "" : "admin/";
  return requestApi(`/api/v1/${prefix}donation-requests?${query}`, init);
}

export function getManagedDonationRequest(volunteer: boolean, id: string, init?: RequestInit) {
  const prefix = volunteer ? "" : "admin/";
  return requestApi(`/api/v1/${prefix}donation-requests/${encodeURIComponent(id)}`, init);
}

export function updateManagedDonationRequestStatus(volunteer: boolean, id: string, status: string) {
  const prefix = volunteer ? "" : "admin/";
  return requestApi(`/api/v1/${prefix}donation-requests/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}
