import type { Metadata } from "next";
import { Suspense } from "react";
import DonorsDirectory from "@/components/donors/DonorsDirectory";

export const metadata: Metadata = { title: "Find Donors — RedLink" };

export default function Page() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#F7F8FA] px-4 py-8 sm:px-6" aria-busy="true" />}>
      <DonorsDirectory />
    </Suspense>
  );
}
