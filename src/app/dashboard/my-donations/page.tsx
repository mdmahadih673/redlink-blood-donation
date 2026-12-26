import { Suspense } from "react";
import { requireRoles } from "@/lib/route-access";
import { MyDonationsPage } from "@/components/dashboard/DonorDashboardPages";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

export default function Page() {
  return <Suspense fallback={<RouteLoading />}><AuthorizedPage /></Suspense>;
}

async function AuthorizedPage() {
  await requireRoles(["donor"]);
  return <MyDonationsPage />;
}

function RouteLoading() {
  return <SkeletonRegion label="Loading your donations" className="space-y-4"><Skeleton className="h-8 w-52" /><Skeleton className="h-4 w-72 max-w-full" /><Skeleton className="h-72 rounded-2xl" /></SkeletonRegion>;
}
