import { Suspense, type ReactNode } from "react";
import { requireRoles } from "@/lib/route-access";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

export default function AdminUsersLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminUsersGate>{children}</AdminUsersGate>
    </Suspense>
  );
}

async function AdminUsersGate({ children }: { children: ReactNode }) {
  await requireRoles(["admin"], "/dashboard");

  return children;
}

function RouteLoading() {
  return <main className="min-h-screen bg-[#F7F8FA] px-4 py-8"><SkeletonRegion label="Loading administrator user management" className="mx-auto max-w-6xl space-y-4"><Skeleton className="h-8 w-56" /><Skeleton className="h-11 w-full rounded-xl" /><Skeleton className="h-80 rounded-2xl" /></SkeletonRegion></main>;
}
