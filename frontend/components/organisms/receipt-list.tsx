import { GET_RECEIPTS_BY_USER } from "@/graphql/queries/receipt";
import { useQuery } from "@apollo/client/react";
import { Receipt } from "@/types/Receipt";
import { ReceiptCard } from "../molecules/receipt-card";

interface ReceiptListProps {
  userId: string;
  onReceiptClick: (receiptId: string) => void;
}

export function ReceiptList({ userId, onReceiptClick }: ReceiptListProps) {
  const { loading, error, data } = useQuery<{ getReceiptsByUser: Receipt[] }>(GET_RECEIPTS_BY_USER, {
    variables: { userId },
  });

  if (loading) return <p>Loading...</p>;
  if (error) {
    console.log(error);
    return <p>Error loading receipts.</p>;
  }

  return (
    <div className="receipt-list">
      {data?.getReceiptsByUser.map((receipt: Receipt) => (
        <ReceiptCard key={receipt.receiptId} currentUserId={userId} receipt={receipt} onClick={onReceiptClick} />
      ))}
    </div>
  );
}