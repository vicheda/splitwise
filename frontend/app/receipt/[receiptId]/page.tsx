"use client";

import { use, useMemo } from "react";
import ReceiptDetails from "@/components/organisms/ReceiptDetails";
import Link from "next/link";
import { useQuery, useMutation } from "@apollo/client/react";
import { GET_RECEIPT, GET_RECEIPT_ITEMS } from "@/graphql/queries/receipt";
import { GET_USER_CLAIMS_FOR_RECEIPT } from "@/graphql/queries/receipt";
import { CREATE_CLAIM, DELETE_CLAIM } from "@/graphql/mutations/receipt";
import { Receipt } from "@/types/Receipt";
import { Item } from "@/types/Item";
import { Claim } from "@/types/Claim";
import { useEffect, useRef } from "react";

type ReceiptQuery = {
    getReceipt: Receipt;
};

type ReceiptItemsQuery = {
    getReceiptItems: Item[];
};

type UserClaimsQuery = {
    getUserClaimsForReceipt: { claimId: string; item: { itemId: string } }[];
};

type CreateClaimMutation = {
    createClaim: Claim;
};

type DeleteClaimMutation = {
    deleteClaim: boolean;
};

export default function ReceiptDetailsPage({
    params,
}: {
    params: Promise<{ receiptId: string }>;
}) {
    const { receiptId } = use(params);
    const socketRef = useRef<WebSocket | null>(null);

    const storedUser = typeof window !== "undefined"
        ? JSON.parse(sessionStorage.getItem("user") ?? "null")
        : null;
    const currentUserId: string | null = storedUser?.id ?? null;

    const receiptQuery = useQuery<ReceiptQuery>(GET_RECEIPT, {
        variables: { receiptId },
    });

    const itemsQuery = useQuery<ReceiptItemsQuery>(GET_RECEIPT_ITEMS, {
        variables: { receiptId },
        fetchPolicy: "cache-and-network",
        notifyOnNetworkStatusChange: true,
    });

    const claimsQuery = useQuery<UserClaimsQuery>(GET_USER_CLAIMS_FOR_RECEIPT, {
        variables: { receiptId, userId: currentUserId },
        skip: !currentUserId,
        fetchPolicy: "cache-and-network",
        notifyOnNetworkStatusChange: true,
    });

    const [createClaimMutation] = useMutation<CreateClaimMutation>(CREATE_CLAIM, {
            refetchQueries: [GET_USER_CLAIMS_FOR_RECEIPT, GET_RECEIPT_ITEMS]
        });
    const [deleteClaimMutation] = useMutation<DeleteClaimMutation>(DELETE_CLAIM, {
        refetchQueries: [GET_USER_CLAIMS_FOR_RECEIPT, GET_RECEIPT_ITEMS]
    });
    // Websocket connection for session synchronization
    useEffect(() => {
        // 1. Establish the connection to the Django Channels room
        const socket = new WebSocket(`ws://localhost:8000/ws/receipt/${receiptId}/`);
        socketRef.current = socket;

        socket.onopen = () => console.log("Joined Receipt Lobby:", receiptId);

        socket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.type === 'item_claimed' || data.type === 'item_unclaimed') {
                console.log("Syncing claim for item:", data.item_id);
                // Add a tiny delay or ensure refetch is called
                if (data.user_id !== currentUserId) {
                    itemsQuery.refetch();
                    claimsQuery.refetch();
                }            
            }
        };
        socket.onclose = () => console.log("Left Receipt Lobby");

        return () => {
            socket.close();
        };
    }, [receiptId, currentUserId]);

    const handleCreateClaim = async (itemId: string, userId: string): Promise<Claim> => {
        const result = await createClaimMutation({
            variables: { itemId, userId },
        });

        if (result.data?.createClaim) {
            // Notify the lobby that a claim happened
            // socketRef.current?.send(JSON.stringify({
            //     action: 'claim_item',
            //     item_id: itemId,
            //     user_id: userId
            // }));
            return result.data.createClaim;
        } 
        throw new Error("Failed to create claim");
    };

    const handleDeleteClaim = async (claimId: string): Promise<boolean> => {
        const result = await deleteClaimMutation({
            variables: { claimId },
        });
        if (!result.data?.deleteClaim) throw new Error("Failed to delete claim");
        return result.data.deleteClaim;
    };

    const memoizedClaims = useMemo(() => {
        return claimsQuery.data?.getUserClaimsForReceipt.map((c) => ({
            claimId: c.claimId,
            itemId: c.item?.itemId,
        })) ?? [];
    }, [claimsQuery.data]);

    const isInitialLoading = 
        (receiptQuery.loading && !receiptQuery.data) || 
        (itemsQuery.loading && !itemsQuery.data) || 
        (claimsQuery.loading && !claimsQuery.data);

    if (isInitialLoading) {
        return <p>Loading receipt and receipt items!</p>;
    }

    if (receiptQuery.error || itemsQuery.error || claimsQuery.error) {
        console.log(receiptQuery.error);
        console.log(itemsQuery.error);
        console.log(claimsQuery.error);
        return <p>Error loading receipt details.</p>;
    }

    if (!receiptQuery.data?.getReceipt || !itemsQuery.data?.getReceiptItems || !currentUserId) {
        return <p className="p-10 text-center">Data missing or session expired.</p>;
    }

    if (!receiptQuery.data?.getReceipt) {
        return <p>Receipt not found.</p>;
    }
    if (!itemsQuery.data?.getReceiptItems) {
        return <p>Receipt items not found.</p>;
    }

    if (!currentUserId) {
        return <p>Not logged in.</p>;
    }

    console.log("initialClaims:", claimsQuery.data);
    console.log("claimsQuery error:", claimsQuery.error);
    console.log("currentUserId:", currentUserId);

    return (
        <div className="flex flex-col">
            <Link href="/">← Go back</Link>
            <ReceiptDetails
                key={receiptId} 
                receipt={receiptQuery.data!.getReceipt}
                items={itemsQuery.data!.getReceiptItems}
                currentUserId={currentUserId!}
                initialClaims={memoizedClaims}
                onCreateClaim={handleCreateClaim}
                onDeleteClaim={handleDeleteClaim}
            />
            {(itemsQuery.loading || claimsQuery.loading) && (
                <div className="fixed bottom-4 right-4 text-xs text-gray-400 bg-white p-2 rounded shadow">
                    Syncing...
                </div>
            )}
        </div>
    );
}