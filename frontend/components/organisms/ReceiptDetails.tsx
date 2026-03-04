"use client"

import { Receipt } from '@/types/Receipt';
import { Item } from '@/types/Item';
import { Claim } from '@/types/Claim';
import {Button} from "../atoms/button";
import { QrCode } from "../atoms/qr-code";
import { useState, useCallback, useEffect } from "react";
import Link from "next/link";

type ReceiptDetailsProps = {
    receipt: Receipt;
    items: Item[];
    currentUserId: string;
    initialClaims: { claimId: string; itemId: string }[];
    // Match schema: create_claim(item_id, user_id) -> ClaimType
    onCreateClaim: (itemId: string, userId: string) => Promise<Claim>;
    // Match schema: delete_claim(claim_id) -> bool
    onDeleteClaim: (claimId: string) => Promise<boolean>;
};

interface ItemClaimState {
    claimId: string | null;   // null = not claimed by current user
    isPending: boolean;       // request is in-flight
    isLockedByOther: boolean; // another user's claim is in-flight (set by real-time update)
    claimedByCount: number;   // total number of users who claimed this item (for split display)
}

function formatCurrency(amount: number) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

export default function ReceiptDetails({
    receipt,
    items,
    currentUserId,
    initialClaims,
    onCreateClaim,
    onDeleteClaim,
}: ReceiptDetailsProps) {
    const [copyFeedback, setCopyFeedback] = useState<string>("");
    const [pendingId, setPendingId] = useState<string | null>(null);

    // Track claim state per item
    // const [claimStates, setClaimStates] = useState<Record<string, ItemClaimState>>(() =>
    //     Object.fromEntries(
    //         items.map((item) => {
    //             const existing = initialClaims.find((c) => c.itemId === item.itemId);
    //             return [
    //                 item.itemId,
    //                 {
    //                     claimId: existing?.claimId ?? null,
    //                     isPending: false,
    //                     isLockedByOther: false,
    //                     claimedByCount: existing ? 1 : 0,
    //                 },
    //             ];
    //         })
    //     )
    // );

    // Re-sync state if initialClaims loads after the component mounts
    // useEffect(() => {
    //     if (initialClaims.length === 0) return;
    //     setClaimStates((prev) =>
    //         Object.fromEntries(
    //             items.map((item) => {
    //                 const existing = initialClaims.find((c) => c.itemId === item.itemId);
    //                 return [
    //                     item.itemId,
    //                     {
    //                         // preserve any pending state from user interaction
    //                         ...prev[item.itemId],
    //                         claimId: existing?.claimId ?? null,
    //                         claimedByCount: existing ? 1 : 0,
    //                     },
    //                 ];
    //             })
    //         )
    //     );
    // }, [initialClaims, items]);

    const handleCopyUrl = () => {
        navigator.clipboard.writeText(receipt.joinUrl)
            .then(() => {
                setCopyFeedback("URL copied to clipboard!");
                setTimeout(() => setCopyFeedback(""), 3000);
            })
            .catch((err) => {
                console.error("Failed to copy URL: ", err);
                setCopyFeedback("Failed to copy URL. Please try again.");
                setTimeout(() => setCopyFeedback(""), 3000);
            });
    };

    // Calculate the current user's subtotal from their claimed items
    // const mySubtotal = items.reduce((sum, item) => {
    //         const state = claimStates[item.itemId];
    //         if (!state || state.claimId === null) return sum;
    //         // Divide by total claims (including others)
    //         return sum + (item.price / (state.claimedByCount || 1));
    //     }, 0);
    const mySubtotal = items.reduce((sum, item) => {
        const myClaim = initialClaims.find(c => c.itemId === item.itemId);
        if (!myClaim) return sum;

        // Level 2 Concurrency: If 2 people claim, price is split.
        // We use item.numClaims which comes from your DB via the items prop.
        const totalClaimsOnItem = item.numClaims || 1; 
        return sum + (item.price / totalClaimsOnItem);
    }, 0);

    // Tax and tip are proportional to the user's share of the subtotal
    const proportion = receipt.subtotal > 0 ? mySubtotal / receipt.subtotal : 0;
    const myTax = receipt.tax * proportion;
    const myTip = receipt.tip * proportion;
    const myTotal = mySubtotal + myTax + myTip;

    // const handleClaimToggle = async (item: Item) => {
    //         if (pendingId) return;

    //         const existingClaim = initialClaims.find(c => c.itemId === item.itemId);
    //         setPendingId(item.itemId);

    //         try {
    //             if (existingClaim) {
    //                 await onDeleteClaim(existingClaim.claimId);
    //             } else {
    //                 await onCreateClaim(item.itemId, currentUserId);
    //             }
    //             // SUCCESS: We don't set state here! 
    //             // The Page.tsx WebSocket hears the broadcast, refetches, 
    //             // and this component re-renders with new props automatically.
    //         } catch (err) {
    //             console.error("Action failed:", err);
    //         } finally {
    //             setPendingId(null);
    //         }
    //     };
    // const handleClaimToggle = useCallback(async (item: Item) => {
    //     const state = claimStates[item.itemId];

    //     // Block if any request is in-flight on this item
    //     if (state.isPending || state.isLockedByOther) return;

    //     const isClaimed = state.claimId !== null;

    //     // Optimistically set pending
    //     setClaimStates((prev) => ({
    //         ...prev,
    //         [item.itemId]: { ...prev[item.itemId], isPending: true },
    //     }));

    //     try {
    //         if (isClaimed) {
    //             // delete_claim(claim_id)
    //             await onDeleteClaim(state.claimId!);
    //             setClaimStates((prev) => ({
    //                 ...prev,
    //                 [item.itemId]: {
    //                     ...prev[item.itemId],
    //                     claimId: null,
    //                     isPending: false,
    //                     claimedByCount: Math.max(0, prev[item.itemId].claimedByCount - 1),
    //                 },
    //             }));
    //         } else {
    //             // create_claim(item_id, user_id)
    //             const newClaim = await onCreateClaim(item.itemId, currentUserId);
    //             setClaimStates((prev) => ({
    //                 ...prev,
    //                 [item.itemId]: {
    //                     ...prev[item.itemId],
    //                     claimId: newClaim.claimId,
    //                     isPending: false,
    //                     claimedByCount: prev[item.itemId].claimedByCount + 1,
    //                 },
    //             }));
    //         }
    //     } catch (err) {
    //         console.error("Failed to update claim: ", err);
    //         // Rollback pending on failure
    //         setClaimStates((prev) => ({
    //             ...prev,
    //             [item.itemId]: { ...prev[item.itemId], isPending: false },
    //         }));
    //     }
    // }, [claimStates, currentUserId, onCreateClaim, onDeleteClaim]);
    const handleClaimToggle = async (item: Item) => {
        console.log("Toggling claim for item:", item.name);

        if (pendingId) return; // Prevent double-clicks

        const existingClaim = initialClaims.find(c => c.itemId === item.itemId);
        setPendingId(item.itemId);

        try {
            if (existingClaim) {
                console.log("Deleting claim:", existingClaim.claimId);
                await onDeleteClaim(existingClaim.claimId);
            } else {
                console.log("Creating claim for item:", item.itemId);
                await onCreateClaim(item.itemId, currentUserId);
            }
            // IMPORTANT: We do NOT set local state here. 
            // We wait for Page.tsx to refetch. This is the only way to 
            // ensure the DB and UI are actually in sync.
        } catch (err) {
            console.error("Mutation failed! Check your backend logs:", err);
        } finally {
            setPendingId(null);
        }
    };

    return (
        <div className="max-w-3xl mx-auto p-4">
            {/* receipt name */}
            <header className="flex flex-col gap-4">
                <Link href="/" className="back-link">Go back</Link>
                <h1 className="receipt-name">{receipt.name}</h1>
            </header>

            {/* QR code invite members */}
            <section className ="bg-white rounded-lg p-4 my-6 border border-[var(--border)]">
                <h2 className="text-lg font-semibold">Invite Members</h2>
                <p className="text-sm text-gray-500">Scan the QR code below to join this receipt:</p>
                <div className="flex justify-center py-5">
                    <QrCode url={receipt.joinUrl} />
                </div>
                <Button onClick={handleCopyUrl} className="w-full">
                    {copyFeedback || "Copy URL"}
                </Button>
            </section>

            {/* receipt members */}
            <section className="bg-white rounded-lg p-4 my-6 border border-[var(--border)]">
                <h2 className="text-lg font-semibold">Members</h2>
                <p className="m-0 text-sm text-gray-900 font-medium py-2">Group Leader: {receipt.groupLeaderId.name}</p>
                <ul className = "list-none p-0 m-0 flex flex-col gap-2">
                    {receipt.users.map((user) => (
                        <li key={user.userId} className="px-3 py-2 bg-gray-100 text-gray-800">{user.name}</li>
                    ))}
                </ul>
            </section>

            {/* your share summary */}
            <section className="bg-white rounded-lg p-4 my-6 border border-[var(--border)]">
                <h2 className="text-lg font-semibold">Your Share</h2>
                <p>Subtotal: {formatCurrency(mySubtotal)}</p>
                <p>Tax: {formatCurrency(myTax)}</p>
                <p>Tip: {formatCurrency(myTip)}</p>
                <div className ="flex justify-between items-center border-t border-[var(--border)] mt-4 pt-4">
                    <p className="text-lg font-bold">Total: {formatCurrency(myTotal)}</p>
                </div>
            </section>

            {/* receipt items with claims */}
            <section className="bg-white rounded-lg p-4 my-6 border border-[var(--border)]">
                <h2 className="text-lg font-semibold">Items</h2>
                <ul className = "list-none p-0 m-0 flex flex-col gap-3">
                    {items.map((item) => {
                        const myClaim = initialClaims.find(c => c.itemId === item.itemId);
                        const isClaimedByMe = !!myClaim;
                        const isSaving = pendingId === item.itemId;

                        return (
                            <li key={item.itemId} className="flex items-center justify-between gap-2">
                                <input
                                    type="checkbox"
                                    checked={isClaimedByMe}
                                    disabled={isSaving}
                                    onChange={() => handleClaimToggle(item)}
                                />
                                <strong style={{ margin: '0 10px' }}>{item.name}</strong>
                                <span>{formatCurrency(item.price)}</span>
                                
                                <span style={{ marginLeft: '15px', color: '#666', fontSize: '0.9em' }}>
                                    {/* Level 2: Real-time Concurrency Proof */}
                                    {item.numClaims} {item.numClaims === 1 ? 'claim' : 'claims'} total
                                </span>

                                {isSaving && <span style={{ marginLeft: '10px' }}>Saving...</span>}
                            </li>
                        );
                    })}
                </ul>
            </section>
        </div>
    );
}