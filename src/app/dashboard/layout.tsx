import { Suspense, type ReactNode } from "react";
import { requireRoles } from "@/lib/route-access";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <DashboardAccessGate>{children}</DashboardAccessGate>
    </Suspense>
  );
}

async function DashboardAccessGate({ children }: { children: ReactNode }) {
  await requireRoles(["donor", "volunteer", "admin"], "/");

  return children;
}

function RouteLoading() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#F7F8FA] px-4 text-sm text-slate-500">
      Checking your account…
    </main>
  );
}
