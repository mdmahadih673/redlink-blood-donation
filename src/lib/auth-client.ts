import { createAuthClient } from "better-auth/react"
import { inferAdditionalFields } from "better-auth/client/plugins";
import type { auth } from "./auth";

export const authClient = createAuthClient({
    // Keep auth and profile API requests on the Express server that owns Better Auth.
    baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000",
    fetchOptions: { credentials: "include" },
    plugins: [inferAdditionalFields<typeof auth>()],
})
