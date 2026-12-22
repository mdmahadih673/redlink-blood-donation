import { Suspense } from "react";
import { requireRoles } from "@/lib/route-access";
import FundingPage from "@/components/funding/FundingPage";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading funding…</div>}>
      <AuthorizedFunding />
    </Suspense>
  );
}

async function AuthorizedFunding() {
  await requireRoles(["donor"]);
  return <FundingPage canceled={false} mine />;
}
