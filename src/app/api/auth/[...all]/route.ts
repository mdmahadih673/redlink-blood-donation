import { toNextJsHandler } from "better-auth/next-js";
import { auth, ensureAuthDatabaseConnection } from "@/lib/auth";

const handlers = toNextJsHandler(auth);

async function handleAuthRequest(request: Request) {
  await ensureAuthDatabaseConnection();
  const handler = handlers[request.method as keyof typeof handlers];
  return handler(request);
}

export const GET = handleAuthRequest;
export const POST = handleAuthRequest;
export const PATCH = handleAuthRequest;
export const PUT = handleAuthRequest;
export const DELETE = handleAuthRequest;
