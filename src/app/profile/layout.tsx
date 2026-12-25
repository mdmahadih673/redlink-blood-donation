import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import DonorDashboardLayout from "@/components/dashboard/DonorDashboardLayout";
import { auth, ensureAuthDatabaseConnection } from "@/lib/auth";
import { getDashboardProfileDestination } from "@/lib/dashboard-routing.mjs";

export default async function ProfileLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={children}>
      <ProfileAccessGate>{children}</ProfileAccessGate>
    </Suspense>
  );
}

async function ProfileAccessGate({ children }: { children: ReactNode }) {
  await ensureAuthDatabaseConnection();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) redirect("/login");

  const profileDestination = getDashboardProfileDestination(session.user.role);
  if (profileDestination !== "/profile") redirect(profileDestination);

  if (session.user.role === "volunteer") {
    return <DonorDashboardLayout role="volunteer">{children}</DonorDashboardLayout>;
  }

  if (session.user.role === "donor") {
    return <DonorDashboardLayout>{children}</DonorDashboardLayout>;
  }

  return children;
}
