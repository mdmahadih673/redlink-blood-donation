import { API_BASE_URL } from "./config";
import { apiFetch } from "./client";

export function requestApi(path: string, init?: RequestInit) {
  return apiFetch(`${API_BASE_URL}${path}`, init);
}

export function requestPublicApi(path: string, init?: RequestInit) {
  return fetch(`${API_BASE_URL}${path}`, init);
}
