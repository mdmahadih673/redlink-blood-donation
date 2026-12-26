import { Suspense } from "react";
import { requireRoles } from "@/lib/route-access";
import FundingPage from "@/components/funding/FundingPage";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

export default function Page() {
  return (
    <Suspense fallback={<SkeletonRegion label="Loading funding" className="grid gap-5 lg:grid-cols-2"><Skeleton className="h-72 rounded-2xl" /><Skeleton className="h-72 rounded-2xl" /></SkeletonRegion>}>
      <AuthorizedFunding />
    </Suspense>
  );
}

async function AuthorizedFunding() {
  await requireRoles(["donor"]);
  return <FundingPage canceled={false} mine />;
}
