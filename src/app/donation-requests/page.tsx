import type { Metadata } from "next";
import PublicDonationRequests from "@/components/donation-requests/PublicDonationRequests";

export const metadata: Metadata = { title: "Donation Requests — RedLink" };

export default function Page() {
  return <PublicDonationRequests />;
}
