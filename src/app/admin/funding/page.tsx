import PreviewPage, { type PreviewRow } from "@/components/admin/PreviewPage";
const rows: PreviewRow[] = [
  {
    primary: "Mahmud Karim",
    secondary: "Contribution · FN-1092",
    detail: "Community support",
    status: "succeeded",
    value: "৳2,500",
  },
  {
    primary: "Sadia Islam",
    secondary: "Contribution · FN-1089",
    detail: "Monthly giving",
    status: "succeeded",
    value: "৳1,000",
  },
  {
    primary: "Anonymous donor",
    secondary: "Contribution · FN-1084",
    detail: "Emergency campaign",
    status: "pending",
    value: "৳750",
  },
];
export default function Page() {
  return (
    <PreviewPage
      title="Funding"
      description="A clear view of community contributions and campaign activity."
      columns={["Contributor", "Campaign / note", "Status", "Amount"]}
      stats={[
        { label: "Total raised", value: "৳3.8L", change: "Preview data" },
        { label: "Contributions", value: "284", change: "Preview data" },
        { label: "This month", value: "৳42,500", change: "Preview data" },
      ]}
      rows={rows}
      kind="funding"
    />
  );
}
