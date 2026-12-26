const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

function normalizeApiUrl(value: string): string {
  return value.replace(/\/$/, "");
}

export function getApiBaseUrl(): string {
  if (configuredApiUrl) {
    const apiUrl = normalizeApiUrl(configuredApiUrl);
    if (process.env.NODE_ENV === "production") {
      let parsed: URL;
      try {
        parsed = new URL(apiUrl);
      } catch {
        throw new Error("NEXT_PUBLIC_API_URL must be a valid absolute HTTPS URL in production.");
      }
      if (parsed.protocol !== "https:" || parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
        throw new Error("NEXT_PUBLIC_API_URL must use HTTPS and must not point to localhost in production.");
      }
    }
    return apiUrl;
  }

  if (process.env.NODE_ENV === "development") {
    return "http://localhost:5000";
  }

  throw new Error("NEXT_PUBLIC_API_URL is required in production.");
}

export const API_BASE_URL = getApiBaseUrl();
