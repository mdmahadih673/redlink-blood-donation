import { Suspense, type ReactNode } from "react";
import { requireRoles } from "@/lib/route-access";
import DonorDashboardLayout from "@/components/dashboard/DonorDashboardLayout";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <DashboardAccessGate>{children}</DashboardAccessGate>
    </Suspense>
  );
}

async function DashboardAccessGate({ children }: { children: ReactNode }) {
  const session = await requireRoles(["donor", "volunteer", "admin"], "/");

  if (session.user.role === "donor") {
    return <DonorDashboardLayout>{children}</DonorDashboardLayout>;
  }

  if (session.user.role === "volunteer") {
    return <DonorDashboardLayout role="volunteer">{children}</DonorDashboardLayout>;
  }

  return children;
}

function RouteLoading() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#F7F8FA] px-4 text-sm text-slate-500">
      Checking your account…
    </main>
  );
}
