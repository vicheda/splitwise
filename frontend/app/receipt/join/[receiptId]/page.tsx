import JoinReceiptForm from "@/components/organisms/join-receipt-form";

export default async function JoinPage({
    params,
}: {
    params: Promise<{ receiptId: string }>;
}) {
    const { receiptId } = await params;
    return <JoinReceiptForm receiptId={receiptId} />;
}