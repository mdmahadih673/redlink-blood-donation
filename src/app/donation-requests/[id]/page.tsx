import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth, ensureAuthDatabaseConnection } from "@/lib/auth";
import { isDemoEmail } from "@/lib/demo-accounts.mjs";
import DonationRequestDetails from "@/components/donation-requests/DonationRequestDetails";

type Props = { params: Promise<{ id: string }> };

async function ProtectedDetails({ params }: Props) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  await ensureAuthDatabaseConnection();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || (process.env.NODE_ENV !== "development" && isDemoEmail(session.user.email))) redirect(`/login?returnTo=${encodeURIComponent(`/donation-requests/${id}`)}`);
  return <DonationRequestDetails id={id} />;
}

export default function Page(props: Props) {
  return <Suspense fallback={<p className="p-8 text-sm text-slate-500">Loading request…</p>}><ProtectedDetails {...props} /></Suspense>;
}
