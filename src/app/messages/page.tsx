import { Suspense } from "react";
import MessagesPage from "@/components/messages/MessagesPage";

export default function Page() {
  return <Suspense fallback={<main className="mx-auto max-w-6xl px-4 py-10 text-sm text-slate-500" aria-busy="true">Loading inbox…</main>}><MessagesPage /></Suspense>;
}
