import { Suspense } from "react";
import { requireRoles } from "@/lib/route-access";
import { MyDonationRequestsPage } from "@/components/dashboard/DonorDashboardPages";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

export default function Page() {
  return <Suspense fallback={<RouteLoading />}><AuthorizedPage /></Suspense>;
}

async function AuthorizedPage() {
  await requireRoles(["donor"]);
  return <MyDonationRequestsPage />;
}

function RouteLoading() {
  return <SkeletonRegion label="Loading your requests" className="space-y-4"><Skeleton className="h-8 w-56" /><Skeleton className="h-10 w-full rounded-xl" /><Skeleton className="h-64 rounded-2xl" /></SkeletonRegion>;
}
