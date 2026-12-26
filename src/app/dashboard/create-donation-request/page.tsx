import { Suspense } from "react";
import { requireRoles } from "@/lib/route-access";
import { CreateDonationRequestPage } from "@/components/dashboard/DonorDashboardPages";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

export default function Page() {
  return <Suspense fallback={<RouteLoading />}><AuthorizedPage /></Suspense>;
}

async function AuthorizedPage() {
  await requireRoles(["donor"]);
  return <CreateDonationRequestPage />;
}

function RouteLoading() {
  return <SkeletonRegion label="Loading request form" className="mx-auto max-w-3xl space-y-5"><Skeleton className="h-8 w-64" /><Skeleton className="h-4 w-80 max-w-full" /><div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2">{Array.from({ length: 8 }, (_, field) => <div key={field}><Skeleton className="h-3 w-28" /><Skeleton className="mt-2 h-10 w-full rounded-xl" /></div>)}</div></SkeletonRegion>;
}
