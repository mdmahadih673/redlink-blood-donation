import type { Metadata } from "next";
import DonorsDirectory from "@/components/donors/DonorsDirectory";

export const metadata: Metadata = { title: "Find Donors — RedLink" };

export default function Page() {
  return <DonorsDirectory />;
}
