import { Suspense, type ReactNode } from "react";
import { requireRoles } from "@/lib/route-access";
import DonorDashboardLayout from "@/components/dashboard/DonorDashboardLayout";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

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
  return <main className="min-h-screen bg-[#F7F8FA] px-4 py-8 sm:px-6"><SkeletonRegion label="Loading dashboard" className="mx-auto max-w-6xl space-y-6"><Skeleton className="h-7 w-52" /><div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /></div><Skeleton className="h-56 rounded-2xl" /></SkeletonRegion></main>;
}
