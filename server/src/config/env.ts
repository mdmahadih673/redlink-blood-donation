import "dotenv/config";

export function getGeminiConfig() {
  return {
    apiKey: process.env.GEMINI_API_KEY,
    primaryModel: process.env.GEMINI_MODEL_PRIMARY,
    secondaryModel: process.env.GEMINI_MODEL_SECONDARY,
  };
}

export function getMongoConfig() {
  return {
    name: process.env.MONGODB_NAME as string,
    url: process.env.MONGODB_URL as string,
  };
}

export function getStripeConfig() {
  return {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
  };
}
