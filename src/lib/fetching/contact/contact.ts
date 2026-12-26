import { requestPublicApi } from "../core/request";

export function submitContactMessage(body: { name: string; email: string; message: string }) {
  return requestPublicApi("/api/v1/contact", {
    method: "POST",
    credentials: "omit",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
