import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const root = new URL("../src/", import.meta.url);

test("shared skeleton disables pulse for reduced-motion users and announces loading", async () => {
  const source = await readFile(new URL("components/ui/skeleton.tsx", root), "utf8");
  assert.match(source, /motion-reduce:animate-none/);
  assert.match(source, /role="status"/);
  assert.match(source, /aria-busy="true"/);
});

test("data-heavy frontend areas use content-shaped skeletons", async () => {
  const files = [
    "components/dashboard/DonorDashboardPages.tsx",
    "components/dashboard/VolunteerDashboardOverview.tsx",
    "components/admin/DonationRequestsPage.tsx",
    "components/admin/payments/PaymentsPage.tsx",
    "components/messages/MessagesPage.tsx",
    "components/profile/ProfilePage.tsx",
    "components/donation-requests/DonationRequestDetails.tsx",
  ];
  const sources = await Promise.all(
    files.map((file) => readFile(new URL(file, root), "utf8")),
  );
  for (const source of sources) {
    assert.match(source, /Skeleton/);
  }
});
