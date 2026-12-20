import PreviewPage, { type PreviewRow } from "@/components/admin/PreviewPage";
const rows: PreviewRow[] = [
  {
    primary: "Payment · pi_8f4…29a",
    secondary: "Mahmud Karim",
    detail: "Card · Visa ending 4242",
    status: "succeeded",
    value: "৳2,500",
  },
  {
    primary: "Payment · pi_02c…e11",
    secondary: "Sadia Islam",
    detail: "Card · Mastercard ending 9901",
    status: "succeeded",
    value: "৳1,000",
  },
  {
    primary: "Payment · pi_412…b07",
    secondary: "Anonymous donor",
    detail: "Checkout session",
    status: "processing",
    value: "৳750",
  },
];
export default function Page() {
  return (
    <PreviewPage
      title="Payments"
      description="Read-only transaction overview. Payment state is controlled by verified payment events."
      columns={["Transaction", "Payer", "Method", "Status", "Amount"]}
      stats={[
        { label: "Successful", value: "271", change: "Preview data" },
        { label: "Processing", value: "4", change: "Preview data" },
        { label: "Gross volume", value: "৳3.8L", change: "Preview data" },
      ]}
      rows={rows}
      kind="payments"
    />
  );
}
