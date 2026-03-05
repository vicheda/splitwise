import { useState } from "react";
import { GET_RECEIPTS_BY_USER, SEARCH_RECEIPTS } from "@/graphql/queries/receipt";
import { useQuery } from "@apollo/client/react";
import { Receipt } from "@/types/Receipt";
import { ReceiptCard } from "../molecules/receipt-card";

interface ReceiptListProps {
  userId: string;
  onReceiptClick: (receiptId: string) => void;
}

export function ReceiptList({ userId, onReceiptClick }: ReceiptListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [committedQuery, setCommittedQuery] = useState("");
  const isSearching = committedQuery.trim().length > 0;

  const { loading: loadingAll, error: errorAll, data: allData } = useQuery<{ getReceiptsByUser: Receipt[] }>(
    GET_RECEIPTS_BY_USER,
    { variables: { userId }, skip: isSearching }
  );

  const { loading: loadingSearch, error: errorSearch, data: searchData } = useQuery<{ searchReceipts: Receipt[] }>(
    SEARCH_RECEIPTS,
    { variables: { userId, query: committedQuery }, skip: !isSearching }
  );

  const loading = isSearching ? loadingSearch : loadingAll;
  const error = isSearching ? errorSearch : errorAll;
  const receipts = isSearching ? searchData?.searchReceipts : allData?.getReceiptsByUser;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      setCommittedQuery(searchQuery.trim());
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    // If the user clears the input, reset immediately
    if (val.trim() === "") setCommittedQuery("");
  };

  return (
    <div className="receipt-list">
      <input
        type="text"
        placeholder="Search by item (e.g. Coke)..."
        value={searchQuery}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        className="w-full p-2 mb-4 border rounded"
      />
      {loading && <p>Loading...</p>}
      {error && <p>Error loading receipts.</p>}
      {!loading && !error && isSearching && receipts?.length === 0 && (
        <p>No receipts found matching "{committedQuery}".</p>
      )}
      {receipts?.map((receipt: Receipt) => (
        <ReceiptCard key={receipt.receiptId} currentUserId={userId} receipt={receipt} onClick={onReceiptClick} />
      ))}
    </div>
  );
}