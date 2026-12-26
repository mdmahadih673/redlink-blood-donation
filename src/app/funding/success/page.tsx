import { Suspense } from "react";
import PaymentResult from "@/components/funding/PaymentResult";
import { requireRoles } from "@/lib/route-access";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

type Props = { searchParams: Promise<{ session_id?: string }> };

async function PaymentContent({ searchParams }: Props) {
  await requireRoles(["donor", "volunteer", "admin"]);
  const { session_id } = await searchParams;
  return <PaymentResult sessionId={session_id} />;
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<SkeletonRegion label="Loading payment" className="mx-auto max-w-xl px-4 py-10"><Skeleton className="h-80 rounded-3xl" /></SkeletonRegion>}>
      <PaymentContent {...props} />
    </Suspense>
  );
}
