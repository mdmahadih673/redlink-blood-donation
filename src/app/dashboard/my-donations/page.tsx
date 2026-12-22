import { Suspense } from "react";
import { requireRoles } from "@/lib/route-access";
import { MyDonationsPage } from "@/components/dashboard/DonorDashboardPages";

export default function Page() {
  return <Suspense fallback={<RouteLoading />}><AuthorizedPage /></Suspense>;
}

async function AuthorizedPage() {
  await requireRoles(["donor"]);
  return <MyDonationsPage />;
}

function RouteLoading() {
  return <div className="p-6 text-sm text-slate-500">Loading your donations…</div>;
}
