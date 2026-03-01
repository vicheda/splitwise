import JoinReceiptForm from "@/components/organisms/join-receipt-form";

export default function JoinPage({
  params,
}: {
  params: { receiptId: string };
}) {
  return <JoinReceiptForm receiptId={params.receiptId} />;
}