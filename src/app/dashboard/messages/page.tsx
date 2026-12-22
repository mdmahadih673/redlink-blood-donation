import { Suspense } from "react";
import { requireRoles } from "@/lib/route-access";
import MessagesPage from "@/components/messages/MessagesPage";

export default function Page() {
  return <Suspense fallback={<RouteLoading />}><AuthorizedPage /></Suspense>;
}

async function AuthorizedPage() {
  await requireRoles(["donor", "volunteer"]);
  return <MessagesPage />;
}

function RouteLoading() {
  return <div className="p-6 text-sm text-slate-500">Loading messages…</div>;
}
