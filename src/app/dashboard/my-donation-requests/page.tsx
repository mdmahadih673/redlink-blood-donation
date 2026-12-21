import { requireRoles } from "@/lib/route-access";
import { MyDonationRequestsPage } from "@/components/dashboard/DonorDashboardPages";

export default async function Page() {
  await requireRoles(["donor"]);
  return <MyDonationRequestsPage />;
}
