"use client";

import { use, useMemo, useState } from "react";
import ReceiptDetails from "@/components/organisms/ReceiptDetails";
import { useQuery, useMutation } from "@apollo/client/react";
import { GET_RECEIPT, GET_RECEIPT_ITEMS } from "@/graphql/queries/receipt";
import { GET_USER_CLAIMS_FOR_RECEIPT } from "@/graphql/queries/receipt";
import { CREATE_CLAIM, DELETE_CLAIM } from "@/graphql/mutations/receipt";
import { Receipt } from "@/types/Receipt";
import { Item } from "@/types/Item";
import { Claim } from "@/types/Claim";
import { useEffect, useRef } from "react";
import { LoadingSkeleton } from "@/components/molecules/loading-skeleton";

type ReceiptQuery = {
    getReceipt: Receipt;
};

type ReceiptItemsQuery = {
    getReceiptItems: Item[];
};

type UserClaimsQuery = {
    getUserClaimsForReceipt: { claimId: string; itemId: string }[];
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

    const [currentUser, setCurrentUser] = useState<{ id: string; username: string } | null>(null);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [lockedItemIds, setLockedItemIds] = useState<Set<string>>(new Set());

    useEffect(() => {
        const storedUser = JSON.parse(localStorage.getItem("user") ?? "null");
        setCurrentUserId(storedUser?.id ?? null);
        if (storedUser) setCurrentUser(storedUser);
    }, []);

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
            refetchQueries: [
                { query: GET_USER_CLAIMS_FOR_RECEIPT, variables: { receiptId, userId: currentUserId } },
                { query: GET_RECEIPT_ITEMS, variables: { receiptId } },
            ],
            awaitRefetchQueries: true,
        });

    const [deleteClaimMutation] = useMutation<DeleteClaimMutation>(DELETE_CLAIM, {
        refetchQueries: [
            { query: GET_USER_CLAIMS_FOR_RECEIPT, variables: { receiptId, userId: currentUserId } },
            { query: GET_RECEIPT_ITEMS, variables: { receiptId } },
        ],
        awaitRefetchQueries: true,
    });

    const currentUserIdRef = useRef<string | null>(currentUserId);
    useEffect(() => {
        currentUserIdRef.current = currentUserId;
    }, [currentUserId]);

    const [activeUsers, setActiveUsers] = useState<{id: string, name: string}[]>([]);

    // Websocket connection for session synchronization
    useEffect(() => {
        if (!currentUserId || !currentUser || !currentUser.username) return;   

        // 1. Establish the connection to the Django Channels room
        const socket = new WebSocket(`ws://localhost:8000/ws/receipt/${receiptId}/`);
        socketRef.current = socket;

        socket.onopen = () => {
            console.log("Joined Receipt Lobby:", receiptId);
            socket.send(JSON.stringify({
                action: 'join',
                user_id: currentUserId,
                user_name: currentUser.username
            }));
        };

        socket.onmessage = (event) => {
            const data = JSON.parse(event.data);

            if (data.type === 'user_joined') {
                    setActiveUsers(prev => {
                        // Don't add if they are already in the list
                        if (prev.find(u => u.id === data.user_id)) return prev;
                        return [...prev, { id: data.user_id, name: data.user_name }];
                    });

                    // CRITICAL: If someone ELSE joined, we send a 'ping_presence' 
                    // so they know WE are here too.
                    if (data.user_id !== currentUserId) {
                        socket.send(JSON.stringify({
                            action: 'ping_presence',
                            user_id: currentUserId,
                            user_name: currentUser?.username
                        }));
                    }
            }
            if (data.type === 'user_left') {
                setActiveUsers(prev => prev.filter(u => u.id !== data.user_id));
            }

            // when someone joins the receipt in the database
            if (data.type === 'receipt_member_joined') {
                console.log("New member joined receipt:", data.user_name);
                // Refetch receipt data to update the participants list
                receiptQuery.refetch();
            }

            if (data.type === 'item_claimed' || data.type === 'item_unclaimed') {
                console.log("Syncing claim for item:", data.item_id);
                // Add a tiny delay or ensure refetch is called
                if (data.user_id !== currentUserIdRef.current) {
                    setLockedItemIds((prev) => new Set(prev).add(data.item_id));
                    Promise.all([itemsQuery.refetch(), claimsQuery.refetch()]).then(() => {
                        // Unlock once synced
                        setLockedItemIds((prev) => {
                            const next = new Set(prev);
                            next.delete(data.item_id);
                            return next;
                        });
                    });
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

        if (!result.data?.createClaim) throw new Error("Failed to create claim");

        await Promise.all([
            claimsQuery.refetch({ receiptId, userId: currentUserId }),
            itemsQuery.refetch({ receiptId }),
        ]);
        return result.data.createClaim;
    };

    const handleDeleteClaim = async (claimId: string): Promise<boolean> => {
        const result = await deleteClaimMutation({
            variables: { claimId },
        });

        if (!result.data?.deleteClaim) throw new Error("Failed to delete claim");

        await Promise.all([
            claimsQuery.refetch({ receiptId, userId: currentUserId }),
            itemsQuery.refetch({ receiptId }),
        ]);

        return result.data.deleteClaim;
    };

    console.log("claimsQuery state:", {
        loading: claimsQuery.loading,
        error: claimsQuery.error,
        data: claimsQuery.data,
        currentUserId,
        skipped: !currentUserId,
    });

    const memoizedClaims = (claimsQuery.data?.getUserClaimsForReceipt ?? [])
        .map((c) => ({
            claimId: c.claimId,
            itemId: c.itemId?.match(/\(([^)]+)\)/)?.[1] ?? null,
        }))
        .filter((c): c is { claimId: string; itemId: string } => c.itemId !== null);

    console.log("memoizedClaims:", JSON.stringify(memoizedClaims));

    if (!receiptQuery.data || !itemsQuery.data || !claimsQuery.data) {
            if (receiptQuery.loading || itemsQuery.loading || claimsQuery.loading) {
                return <LoadingSkeleton />;
            }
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

    return (
        <div className="flex flex-col">
            <ReceiptDetails
                key={receiptId} 
                receipt={receiptQuery.data!.getReceipt}
                items={itemsQuery.data!.getReceiptItems}
                lockedItemIds={lockedItemIds}
                currentUserId={currentUserId!}
                activeUsers={activeUsers}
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