import { requestApi, requestPublicApi } from "../core/request";

export function getOwnProfile(init?: RequestInit) {
  return requestApi("/api/v1/users/me", init);
}

export function updateOwnProfileRequest(body: unknown) {
  return requestApi("/api/v1/users/me", {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function getPublicDonorProfile(id: string, init?: RequestInit) {
  return requestPublicApi(`/api/v1/users/search/${encodeURIComponent(id)}`, init);
}
