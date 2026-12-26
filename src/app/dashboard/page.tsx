import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireRoles } from "@/lib/route-access";
import { DonorDashboardOverview } from "@/components/dashboard/DonorDashboardPages";
import VolunteerDashboardOverview from "@/components/dashboard/VolunteerDashboardOverview";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

export default function DashboardPage() {
  return (
    <Suspense fallback={<SkeletonRegion label="Loading dashboard" className="space-y-6"><Skeleton className="h-7 w-56" /><div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /></div><Skeleton className="h-52 rounded-2xl" /></SkeletonRegion>}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const session = await requireRoles(["donor", "volunteer", "admin"]);
  const role = session.user.role;

  if (role === "admin") {
    redirect("/admin/dashboard");
  }

  if (role === "donor") {
    return <DonorDashboardOverview name={session.user.name || "Donor"} />;
  }

  return <VolunteerDashboardOverview name={session.user.name || "Volunteer"} />;
}
