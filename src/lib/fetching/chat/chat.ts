import { requestPublicApi } from "../core/request";

export function streamChatResponse(body: unknown, signal: AbortSignal) {
  return requestPublicApi("/api/v1/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
}
