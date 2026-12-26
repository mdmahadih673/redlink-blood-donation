import { requestApi } from "../core/request";

export function getAdminUsers(query: string, init?: RequestInit) {
  return requestApi(`/api/v1/admin/users?${query}`, init);
}

export function updateAdminUser(id: string, field: string, value: string) {
  return requestApi(`/api/v1/admin/users/${encodeURIComponent(id)}/${encodeURIComponent(field)}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ [field]: value }),
  });
}

export function updateAdminUserStatus(id: string, status: string) {
  return requestApi(`/api/v1/admin/users/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}

export function updateAdminUserRole(id: string, role: string) {
  return requestApi(`/api/v1/admin/users/${encodeURIComponent(id)}/role`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
}
