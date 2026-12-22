import { Suspense } from "react";
import DonationRequestsPage from "@/components/admin/DonationRequestsPage";
import { requireRoles } from "@/lib/route-access";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading donation requests…</div>}>
      <AuthorizedDonationRequests />
    </Suspense>
  );
}

async function AuthorizedDonationRequests() {
  const session = await requireRoles(["admin", "volunteer"], "/dashboard");
  return <DonationRequestsPage volunteer={session.user.role === "volunteer"} />;
}
