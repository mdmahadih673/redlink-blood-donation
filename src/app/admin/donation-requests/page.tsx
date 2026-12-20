import PreviewPage, { type PreviewRow } from "@/components/admin/PreviewPage";
const rows: PreviewRow[] = [
  {
    primary: "Ayesha Rahman",
    secondary: "Request · RL-2048",
    detail: "O+ · Dhaka Medical College",
    status: "pending",
    value: "Today",
  },
  {
    primary: "Tanvir Hasan",
    secondary: "Request · RL-2047",
    detail: "B− · Chattogram General",
    status: "inprogress",
    value: "Yesterday",
  },
  {
    primary: "Nusrat Jahan",
    secondary: "Request · RL-2042",
    detail: "A+ · Rangpur Medical",
    status: "done",
    value: "12 Dec",
  },
  {
    primary: "Farhan Ahmed",
    secondary: "Request · RL-2039",
    detail: "AB+ · Sylhet MAG Osmani",
    status: "canceled",
    value: "10 Dec",
  },
];
export default function Page() {
  return (
    <PreviewPage
      title="Donation requests"
      description="Review incoming blood requests and monitor their progress across the network."
      columns={[
        "Request / requester",
        "Blood group / hospital",
        "Status",
        "Created",
      ]}
      stats={[
        { label: "Open requests", value: "28", change: "Preview data" },
        { label: "In progress", value: "12", change: "Preview data" },
        { label: "Completed this month", value: "146", change: "Preview data" },
      ]}
      rows={rows}
      kind="requests"
    />
  );
}
