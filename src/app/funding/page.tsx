import { Suspense } from "react";
import { redirect } from "next/navigation";
import FundingPage from "@/components/funding/FundingPage";
import { requireRoles } from "@/lib/route-access";

type FundingPageProps = {
  searchParams: Promise<{ session_id?: string; canceled?: string; view?: string }>;
};

export default function Page(props: FundingPageProps) {
  return (
    <Suspense
      fallback={<p className="p-6 text-sm text-slate-500">Loading funding…</p>}
    >
      <FundingContent {...props} />
    </Suspense>
  );
}

async function FundingContent({ searchParams }: FundingPageProps) {
  const session = await requireRoles(["donor", "volunteer", "admin"]);
  const params = await searchParams;
  if (params.session_id) redirect(`/funding/success?session_id=${encodeURIComponent(params.session_id)}`);
  if (session.user.role === "donor") {
    redirect(params.canceled === "1" ? "/dashboard/funding?canceled=1" : "/dashboard/funding");
  }
  return (
    <FundingPage
      canceled={params.canceled === "1"}
      mine={params.view === "mine"}
    />
  );
}
