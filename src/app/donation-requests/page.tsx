import type { Metadata } from "next";
import { Suspense } from "react";
import PublicDonationRequests from "@/components/donation-requests/PublicDonationRequests";

export const metadata: Metadata = { title: "Donation Requests — RedLink" };

export default function Page() {
  return <Suspense fallback={<main className="min-h-screen bg-[#F7F8FA] px-4 py-8 sm:px-6" aria-busy="true" />}><PublicDonationRequests /></Suspense>;
}
