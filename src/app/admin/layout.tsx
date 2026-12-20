import { Suspense, type ReactNode } from "react";
import AdminLayoutClient from "@/components/admin/AdminLayoutClient";
import { requireRoles } from "@/lib/route-access";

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
  return (
    <main className="grid min-h-screen place-items-center bg-[#F7F8FA] px-4 text-sm text-slate-500">
      Checking administrator access…
    </main>
  );
}
