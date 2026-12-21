import { requireRoles } from "@/lib/route-access";
import MessagesPage from "@/components/messages/MessagesPage";

export default async function Page() {
  await requireRoles(["donor", "volunteer"]);
  return <MessagesPage />;
}
