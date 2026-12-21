import { requireRoles } from "@/lib/route-access";
import { MyDonationsPage } from "@/components/dashboard/DonorDashboardPages";

export default async function Page() {
  await requireRoles(["donor"]);
  return <MyDonationsPage />;
}
