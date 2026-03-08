import { useEffect, useState } from "react";
import { GET_RECEIPTS_BY_USER, SEARCH_RECEIPTS, GET_USER_CLAIMS_FOR_RECEIPT } from "@/graphql/queries/receipt";
import { useQuery, useLazyQuery } from "@apollo/client/react";
import { Receipt } from "@/types/Receipt";
import { ReceiptCard } from "../molecules/receipt-card";
import { ClaimToggle, ClaimFilter } from "../molecules/claim-toggle";
import { LoadingSkeleton } from "../molecules/loading-skeleton";
interface ReceiptListProps {
  userId: string;
  onReceiptClick: (receiptId: string) => void;
}

interface UserClaimsForReceiptResponse {
  getUserClaimsForReceipt: {
    claimId: string;
    itemId: string;
  }[];
}

export function ReceiptList({ userId, onReceiptClick }: ReceiptListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [committedQuery, setCommittedQuery] = useState("");
  const isSearching = committedQuery.trim().length > 0;

  // check if a receipt is being created
  const [isCreating, setIsCreating] = useState(false);
  const [receiptCountOnArrival, setReceiptCountOnArrival] = useState<number | null>(null);

  // use this for toggling receipts by all, claimed (if user has any claims), or unclaimed
  const [claimFilter, setClaimFilter] = useState<ClaimFilter>("all");
  const [userClaims, setUserClaims] = useState<Record<string, number>>({});

  const { loading: loadingAll, error: errorAll, data: allData, refetch: refetchAll } = useQuery<{ getReceiptsByUser: Receipt[] }>(
    GET_RECEIPTS_BY_USER,
    { 
      variables: { userId }, 
      skip: isSearching,
      fetchPolicy: "cache-and-network"
    }
  );

  const { loading: loadingSearch, error: errorSearch, data: searchData } = useQuery<{ searchReceipts: Receipt[] }>(
    SEARCH_RECEIPTS,
    { variables: { userId, query: committedQuery }, skip: !isSearching }
  );

  const loading = isSearching ? loadingSearch : loadingAll;
  const error = isSearching ? errorSearch : errorAll;
  const receipts = isSearching ? searchData?.searchReceipts : allData?.getReceiptsByUser;

  // lazy query for event driven actions -> toggling the claim toggle
  const [fetchClaims] = useLazyQuery<UserClaimsForReceiptResponse>(GET_USER_CLAIMS_FOR_RECEIPT);

  // check if a receipt is being created on mount
  useEffect(() => {
    const creatingReceipt = sessionStorage.getItem("creatingReceipt");
    if (creatingReceipt) {
      setIsCreating(true);
      // get current count when we detect creation started
      setReceiptCountOnArrival(receipts?.length ?? 0);
    }

    // check if user just joined a receipt, refetch if so
    const joiningReceipt = sessionStorage.getItem("joiningReceipt");
    if (joiningReceipt) {
      sessionStorage.removeItem("joiningReceipt");
      refetchAll();
    }
    
    // Refetch when returning to this page (e.g., from receipt details)
    // This ensures we see any membership changes that happened via WebSocket
    refetchAll();
  }, [refetchAll]);

  // show skeleton only when receipt count increases (new receipt is added)
  useEffect(() => {
    if (!isCreating || receiptCountOnArrival === null) return;
    
    const currentCount = receipts?.length ?? 0;
    // remove skeleton when new receipt count > as new receipt has been loaded
    if (currentCount > receiptCountOnArrival) {
      sessionStorage.removeItem("creatingReceipt");
      setIsCreating(false);
    }
  }, [receipts]);

  // need to fetch the claims for the receipt each time the page reloads 
  useEffect(() => {
    if (!receipts) return;

    let cancelled = false;

    const fetchAllClaims = async () => {
      const newClaims: Record<string, number> = {};

      for (const receipt of receipts) {
        if (cancelled) return;

        try {
          const result = await fetchClaims({
            variables: {
              receiptId: receipt.receiptId,
              userId: userId,
            },
          });
          if (cancelled) return;

          newClaims[receipt.receiptId] = result.data?.getUserClaimsForReceipt?.length ?? 0;
        } catch (err) {
            if (err instanceof Error && (err.name === 'AbortError' || cancelled)) return;
            if (cancelled) return;
            throw err;
        }
      }

      setUserClaims(newClaims);
    };


    fetchAllClaims();

    return () => {
      cancelled = true;
    };

  }, [receipts, fetchClaims, userId]);

  // filter for receiptsi based on if the user has any claims
  const filteredReceipts = receipts?.filter((receipt: Receipt) => {
    if (claimFilter == "all") {
      return true; 
    }

    const claimCount = userClaims[receipt.receiptId] ?? 0;
    if (claimFilter === "claimed") {
      return claimCount > 0; 
    }

    if (claimFilter === "unclaimed") {
      return claimCount === 0; 
    }

    if (!userClaims[receipt.receiptId] && claimFilter !== "all") {
      return false;
    }

    return true; 
  })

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
      <ClaimToggle value={claimFilter} onChange={setClaimFilter} />

      {loading && (
        <div className="space-y-4">
          {[...Array(3)].map((_, idx) => (
            <LoadingSkeleton key={idx}/>
          ))}
        </div>
      )}
      {error && <p>Error loading receipts.</p>}
      {!loading && !error && isSearching && receipts?.length === 0 && (
        <p>No receipts found matching "{committedQuery}".</p>
      )}

      {/* show skeleton for receipt being created */}
      {isCreating && <LoadingSkeleton />}

      {filteredReceipts?.map((receipt: Receipt) => (
        <ReceiptCard key={receipt.receiptId} currentUserId={userId} receipt={receipt} onClick={onReceiptClick} />
      ))}
    </div>
  );
}