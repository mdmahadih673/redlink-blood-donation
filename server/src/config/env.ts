import "dotenv/config";

export function getBetterAuthBaseUrl(): string {
  const configured = (
    process.env.BETTER_AUTH_URL ||
    process.env.NEXT_AUTH_URL ||
    process.env.CLIENT_ORIGIN ||
    (process.env.NODE_ENV !== "production" ? "http://localhost:3000" : "")
  )
    .split(",")[0]
    .trim();

  if (!configured) {
    throw new Error("BETTER_AUTH_URL is required in production.");
  }

  const url = new URL(configured);
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("BETTER_AUTH_URL must use HTTPS in production.");
  }
  return url.origin;
}

export function getClientOrigins(): string[] {
  const configured = process.env.CLIENT_ORIGIN?.trim();
  if (!configured) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("CLIENT_ORIGIN is required in production.");
    }
    return ["http://localhost:3000"];
  }

  return configured
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map((origin) => new URL(origin).origin);
}

export function getGeminiConfig() {
  return {
    apiKey: process.env.GEMINI_API_KEY,
    primaryModel: process.env.GEMINI_MODEL_PRIMARY,
    secondaryModel: process.env.GEMINI_MODEL_SECONDARY,
  };
}

export function getMongoConfig() {
  if (!process.env.MONGODB_URL) {
    throw new Error("MONGODB_URL is required.");
  }
  if (!process.env.MONGODB_NAME) {
    throw new Error("MONGODB_NAME is required.");
  }
  return {
    name: process.env.MONGODB_NAME,
    url: process.env.MONGODB_URL,
  };
}

export function getStripeConfig() {
  return {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  };
}
