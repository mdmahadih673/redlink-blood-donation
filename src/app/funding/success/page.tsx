import { Suspense } from "react";
import PaymentResult from "@/components/funding/PaymentResult";
import { requireRoles } from "@/lib/route-access";

type Props = { searchParams: Promise<{ session_id?: string }> };

async function PaymentContent({ searchParams }: Props) {
  await requireRoles(["donor", "volunteer", "admin"]);
  const { session_id } = await searchParams;
  return <PaymentResult sessionId={session_id} />;
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-slate-600">Loading payment…</p>}>
      <PaymentContent {...props} />
    </Suspense>
  );
}
