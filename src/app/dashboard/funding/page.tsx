import { requireRoles } from "@/lib/route-access";
import FundingPage from "@/components/funding/FundingPage";

export default async function Page() {
  await requireRoles(["donor"]);
  return <FundingPage canceled={false} mine />;
}
