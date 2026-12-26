import { Suspense } from "react";
import { requireRoles } from "@/lib/route-access";
import MessagesPage from "@/components/messages/MessagesPage";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

export default function Page() {
  return <Suspense fallback={<RouteLoading />}><AuthorizedPage /></Suspense>;
}

async function AuthorizedPage() {
  await requireRoles(["donor", "volunteer"]);
  return <MessagesPage />;
}

function RouteLoading() {
  return <SkeletonRegion label="Loading messages" className="grid h-[34rem] overflow-hidden rounded-2xl border border-slate-200 bg-white md:grid-cols-[18rem_1fr]"><div className="space-y-4 p-4">{[0, 1, 2, 3].map((row) => <div key={row} className="flex gap-3"><Skeleton className="h-10 w-10 rounded-full" /><div className="flex-1"><Skeleton className="h-3 w-28" /><Skeleton className="mt-2 h-3 w-40" /></div></div>)}</div><div className="hidden space-y-4 p-5 md:block"><Skeleton className="h-14 w-2/3 rounded-2xl" /><Skeleton className="ml-auto h-14 w-3/4 rounded-2xl" /></div></SkeletonRegion>;
}
