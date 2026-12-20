import { Suspense, type ReactNode } from "react";
import { requireRoles } from "@/lib/route-access";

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
  return (
    <main className="grid min-h-screen place-items-center bg-[#F7F8FA] px-4 text-sm text-slate-500">
      Checking administrator access…
    </main>
  );
}
