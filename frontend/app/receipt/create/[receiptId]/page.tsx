// enables UI streaming 
import { Suspense } from "react";
import ReceiptForm from "./ReceiptForm";

async function getReceipt(receiptId: string) {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/receipt/${receiptId}`,
    { cache: "no-store" }
  );

  if (!res.ok) return null;
  return res.json();
}

export default async function Page({
  params,
}: {
  params: { receiptId: string };
}) {
  const receipt = await getReceipt(params.receiptId);

  return (
    <Suspense fallback={<div>Loading receipt...</div>}>
      <ReceiptForm receipt={receipt} receiptId={params.receiptId} />
    </Suspense>
  );
}