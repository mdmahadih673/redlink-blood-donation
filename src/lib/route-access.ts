import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, ensureAuthDatabaseConnection } from "@/lib/auth";
import type { UserRole } from "@/types/user";
import { isDemoEmail } from "./demo-accounts.mjs";

export async function requireRoles(
  allowedRoles: readonly UserRole[],
  deniedPath = "/",
) {
  await ensureAuthDatabaseConnection();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session || (process.env.NODE_ENV !== "development" && isDemoEmail(session.user.email))) {
    redirect("/login");
  }

  if (!session.user.role) {
    redirect("/login");
  }

  if (!allowedRoles.some((allowedRole) => allowedRole === session.user.role)) {
    redirect(deniedPath);
  }

  return session;
}
