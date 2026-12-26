let pendingTokenRequest: Promise<string> | null = null;

async function fetchAccessToken() {
  const response = await fetch("/api/auth/token", {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Your session has expired. Please sign in again.");

  const body = (await response.json()) as { token?: string };
  if (!body.token) throw new Error("Could not get an access token. Please sign in again.");
  return body.token;
}

export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const request = pendingTokenRequest ?? (pendingTokenRequest = fetchAccessToken());
  let token: string;
  try {
    token = await request;
  } finally {
    if (pendingTokenRequest === request) pendingTokenRequest = null;
  }

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  return fetch(input, {
    ...init,
    credentials: init.credentials ?? "include",
    headers,
  });
}
