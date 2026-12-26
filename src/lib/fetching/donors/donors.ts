import { requestApi, requestPublicApi } from "../core/request";
import { API_BASE_URL } from "../core/config";
import { createDonorSearchUrl } from "./search-request.mjs";

type DonorSearchFilters = {
  submitted: boolean;
  page: number;
  search: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  availability: string;
};

export function searchDonors(query: string, init?: RequestInit) {
  return requestPublicApi(`/api/v1/users/search?${query}`, init);
}

export function getDonorsFromSearchUrl(url: string, init?: RequestInit) {
  return fetch(url, init);
}

export function searchDonorsWithFilters(filters: DonorSearchFilters, init?: RequestInit) {
  const url = createDonorSearchUrl(API_BASE_URL, filters);
  return url ? getDonorsFromSearchUrl(url, init) : Promise.resolve(null);
}

export function startDonorConversation(recipientId: string) {
  return requestApi("/api/v1/messages/conversations", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ recipientId }),
  });
}
