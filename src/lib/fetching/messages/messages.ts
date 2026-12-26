import { requestApi } from "../core/request";

export function getConversations(init?: RequestInit) {
  return requestApi("/api/v1/messages/conversations", init);
}

export function getConversationMessages(id: string, page: number, init?: RequestInit) {
  return requestApi(`/api/v1/messages/conversations/${encodeURIComponent(id)}/messages?page=${page}&limit=5`, init);
}

export function sendConversationMessage(id: string, text: string) {
  return requestApi(`/api/v1/messages/conversations/${encodeURIComponent(id)}/messages`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
}

export function moderateConversation(id: string, action: "report" | "block" | "unblock", reason?: string) {
  return requestApi(`/api/v1/messages/conversations/${encodeURIComponent(id)}/${action === "report" ? "report" : "block"}`, {
    method: action === "unblock" ? "DELETE" : "POST",
    credentials: "include",
    ...(action === "report"
      ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason }) }
      : {}),
  });
}
