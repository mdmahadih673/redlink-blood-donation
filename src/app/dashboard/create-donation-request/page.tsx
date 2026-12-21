import { requireRoles } from "@/lib/route-access";
import { CreateDonationRequestPage } from "@/components/dashboard/DonorDashboardPages";

export default async function Page() {
  await requireRoles(["donor"]);
  return <CreateDonationRequestPage />;
}
