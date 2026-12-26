import { Suspense } from "react";
import { redirect } from "next/navigation";
import FundingPage from "@/components/funding/FundingPage";
import { requireRoles } from "@/lib/route-access";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

type FundingPageProps = {
  searchParams: Promise<{ session_id?: string; canceled?: string; view?: string }>;
};

export default function Page(props: FundingPageProps) {
  return (
    <Suspense
      fallback={<SkeletonRegion label="Loading funding" className="mx-auto grid max-w-6xl gap-5 px-4 py-8 lg:grid-cols-[.8fr_1.2fr]"><Skeleton className="h-[28rem] rounded-3xl" /><Skeleton className="h-[28rem] rounded-3xl" /></SkeletonRegion>}
    >
      <FundingContent {...props} />
    </Suspense>
  );
}

async function FundingContent({ searchParams }: FundingPageProps) {
  await requireRoles(["donor", "volunteer", "admin"]);
  const params = await searchParams;
  if (params.session_id) redirect(`/funding/success?session_id=${encodeURIComponent(params.session_id)}`);
  return (
    <FundingPage
      canceled={params.canceled === "1"}
      mine={params.view === "mine"}
    />
  );
}
