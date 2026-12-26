import { requestApi, requestPublicApi } from "../core/request";

export function getPublicDonationRequests(query: string, init?: RequestInit) {
  return requestPublicApi(`/api/v1/donation-requests/public?${query}`, init);
}

export function getDonationRequests(query: string, init?: RequestInit) {
  return requestApi(`/api/v1/donation-requests?${query}`, init);
}

export function getMyDonations(query: string, init?: RequestInit) {
  return requestApi(`/api/v1/donation-requests/my-donations?${query}`, init);
}

export function getDonationRequest(id: string, init?: RequestInit) {
  return requestApi(`/api/v1/donation-requests/${encodeURIComponent(id)}`, init);
}

export function createDonationRequest(body: unknown) {
  return requestApi("/api/v1/donation-requests", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function updateDonationRequest(id: string, body: unknown) {
  return requestApi(`/api/v1/donation-requests/${encodeURIComponent(id)}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function updateDonationRequestStatus(id: string, status: string) {
  return requestApi(`/api/v1/donation-requests/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}

export function deleteDonationRequest(id: string) {
  return requestApi(`/api/v1/donation-requests/${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "include",
  });
}

export function confirmDonation(id: string, body: unknown) {
  return requestApi(`/api/v1/donation-requests/${encodeURIComponent(id)}/donate`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
