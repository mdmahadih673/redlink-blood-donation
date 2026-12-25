import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";
import type { auth } from "./auth";

export const authClient = createAuthClient({
  // Next.js handles Better Auth requests using its existing server configuration.
  baseURL:
    typeof window === "undefined"
      ? process.env.BETTER_AUTH_URL || process.env.NEXT_AUTH_URL || process.env.CLIENT_ORIGIN || ""
      : window.location.origin,
  basePath: "/api/auth",
  fetchOptions: { credentials: "include" },
  plugins: [inferAdditionalFields<typeof auth>(), jwtClient()],
});
