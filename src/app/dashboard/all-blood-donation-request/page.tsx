import { Suspense } from "react";
import DonationRequestsPage from "@/components/admin/DonationRequestsPage";
import { requireRoles } from "@/lib/route-access";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

export default function Page() {
  return (
    <Suspense fallback={<SkeletonRegion label="Loading donation requests" className="space-y-4"><Skeleton className="h-9 w-64" /><Skeleton className="h-14 rounded-xl" /><Skeleton className="h-80 rounded-2xl" /></SkeletonRegion>}>
      <AuthorizedDonationRequests />
    </Suspense>
  );
}

async function AuthorizedDonationRequests() {
  const session = await requireRoles(["admin", "volunteer"], "/dashboard");
  return <DonationRequestsPage volunteer={session.user.role === "volunteer"} />;
}
