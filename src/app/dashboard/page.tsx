import { redirect } from "next/navigation";
import { requireRoles } from "@/lib/route-access";
import { DonorDashboardOverview } from "@/components/dashboard/DonorDashboardPages";
import VolunteerDashboardOverview from "@/components/dashboard/VolunteerDashboardOverview";

export default async function DashboardPage() {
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
