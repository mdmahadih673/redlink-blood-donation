import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth, ensureAuthDatabaseConnection } from "@/lib/auth";
import DonationRequestDetails from "@/components/donation-requests/DonationRequestDetails";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

type Props = { params: Promise<{ id: string }> };

async function ProtectedDetails({ params }: Props) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  await ensureAuthDatabaseConnection();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect(`/login?returnTo=${encodeURIComponent(`/donation-requests/${id}`)}`);
  return <DonationRequestDetails id={id} />;
}

export default function Page(props: Props) {
  return <Suspense fallback={<main className="mx-auto max-w-6xl px-4 py-8"><SkeletonRegion label="Loading donation request" className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-5"><Skeleton className="h-8 w-52" /><Skeleton className="mt-5 h-4 w-3/4" /><Skeleton className="mt-3 h-4 w-2/3" /><Skeleton className="mt-6 h-40 rounded-xl" /><Skeleton className="mt-5 h-10 w-36 rounded-xl" /></SkeletonRegion></main>}><ProtectedDetails {...props} /></Suspense>;
}
