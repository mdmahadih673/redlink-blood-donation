import { Suspense, type ReactNode } from "react";
import AdminLayoutClient from "@/components/admin/AdminLayoutClient";
import { requireRoles } from "@/lib/route-access";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminAccessGate>{children}</AdminAccessGate>
    </Suspense>
  );
}

async function AdminAccessGate({ children }: { children: ReactNode }) {
  await requireRoles(["admin"], "/dashboard");

  return <AdminLayoutClient>{children}</AdminLayoutClient>;
}

function RouteLoading() {
  return <main className="min-h-screen bg-[#F7F8FA] px-4 py-8 sm:px-6"><SkeletonRegion label="Loading administrator workspace" className="mx-auto max-w-6xl space-y-6"><Skeleton className="h-7 w-56" /><div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /></div><Skeleton className="h-64 rounded-2xl" /></SkeletonRegion></main>;
}
