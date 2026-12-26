import { requestApi } from "../core/request";

export function getFundingLeaderboard(init?: RequestInit) {
  return requestApi("/api/v1/fundings/leaderboard", init);
}

export function getFundings(query: string, init?: RequestInit) {
  return requestApi(`/api/v1/fundings?${query}`, init);
}

export function getMyFundingDetails(id: string, init?: RequestInit) {
  return requestApi(`/api/v1/fundings/mine/${encodeURIComponent(id)}`, init);
}

export function createFundingCheckout(body: unknown) {
  return requestApi("/api/v1/fundings/create-checkout-session", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function getFundingCheckoutStatus(sessionId: string, init?: RequestInit) {
  return requestApi(`/api/v1/fundings/checkout/${encodeURIComponent(sessionId)}`, init);
}

export function getTotalFunding(init?: RequestInit) {
  return requestApi("/api/v1/fundings/stats/total", init);
}
