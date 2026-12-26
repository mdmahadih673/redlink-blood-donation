import { Suspense } from "react";
import MessagesPage from "@/components/messages/MessagesPage";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

export default function Page() {
  return <Suspense fallback={<main className="mx-auto max-w-6xl px-4 py-10"><SkeletonRegion label="Loading inbox" className="grid h-[36rem] overflow-hidden rounded-2xl border border-slate-200 bg-white md:grid-cols-[20rem_1fr]"><div className="space-y-4 border-b border-slate-100 p-4 md:border-b-0 md:border-r">{[0, 1, 2, 3, 4].map((row) => <div key={row} className="flex gap-3"><Skeleton className="h-10 w-10 rounded-full" /><div className="flex-1"><Skeleton className="h-3 w-32" /><Skeleton className="mt-2 h-3 w-44" /></div></div>)}</div><div className="hidden space-y-4 p-6 md:block"><Skeleton className="h-14 w-3/4 rounded-2xl" /><Skeleton className="ml-auto h-14 w-2/3 rounded-2xl" /><Skeleton className="h-14 w-3/4 rounded-2xl" /></div></SkeletonRegion></main>}><MessagesPage /></Suspense>;
}
