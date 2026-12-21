import DonationRequestsPage from "@/components/admin/DonationRequestsPage";
import { requireRoles } from "@/lib/route-access";

export default async function Page() {
  const session = await requireRoles(["admin", "volunteer"], "/dashboard");
  return <DonationRequestsPage volunteer={session.user.role === "volunteer"} />;
}
