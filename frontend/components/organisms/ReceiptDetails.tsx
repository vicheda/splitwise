"use client"

import { Receipt } from '@/types/Receipt';
import { Item } from '@/types/Item';
import { Claim } from '@/types/Claim';
import { QrCode } from "../atoms/qr-code";
import { useState, useCallback, useRef, useEffect, useMemo } from "react";

type ReceiptDetailsProps = {
    receipt: Receipt;
    items: Item[];
    currentUserId: string;
    initialClaims: { claimId: string; itemId: string }[];
    onCreateClaim: (itemId: string, userId: string) => Promise<Claim>;
    onDeleteClaim: (claimId: string) => Promise<boolean>;
};

interface ItemClaimState {
    claimId: string | null;
    isPending: boolean;
    isLockedByOther: boolean;
    claimedByCount: number;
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

    // filter out non-item items and memoize it so it doesn't cause render loops
    const safeItems = useMemo(() => {
        return items?.filter((item) => {
            if (!item) return false;
            const name = item.name.toLowerCase();
            return !name.includes("total") && !name.includes("cash") && !name.includes("change");
        }) || [];
    }, [items]);

    // track claim state per item
    const [claimStates, setClaimStates] = useState<Record<string, ItemClaimState>>(() =>
        Object.fromEntries(
            safeItems.map((item) => {
                const existing = initialClaims.find((c) => c.itemId === item.itemId);
                return [
                    item.itemId,
                    {
                        claimId: existing?.claimId ?? null,
                        isPending: false,
                        isLockedByOther: false,
                        claimedByCount: existing ? 1 : 0,
                    },
                ];
            })
        )
    );

    // sync server claims into local state on mount / re-navigation.
    // uses functional update to preserve pending items' optimistic state.
    useEffect(() => {
        setClaimStates((prev) =>
            Object.fromEntries(
                safeItems.map((item) => {
                    const prevState = prev[item.itemId];

                    // if a mutation is in-flight for this item, keep its optimistic state
                    if (prevState?.isPending) {
                        return [item.itemId, prevState];
                    }

                    const existing = initialClaims.find((c) => c.itemId === item.itemId);
                    return [
                        item.itemId,
                        {
                            claimId: existing?.claimId ?? null,
                            isPending: false,
                            isLockedByOther: false,
                            claimedByCount: existing ? 1 : 0,
                        },
                    ];
                })
            )
        );
    }, [initialClaims, safeItems]);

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

    // calculate the current user's subtotal 
    const mySubtotal = safeItems.reduce((sum, item) => {
        const state = claimStates[item.itemId];
        if (!state || state.claimId === null) return sum;
        const share = state.claimedByCount > 0 ? item.price / state.claimedByCount : item.price;
        return sum + share;
    }, 0);

    const proportion = receipt.subtotal > 0 ? mySubtotal / receipt.subtotal : 0;
    const myTax = receipt.tax * proportion;
    const myTip = receipt.tip * proportion;
    const myTotal = mySubtotal + myTax + myTip;

    // keep ref to the latest claimStates so handleClaimToggle always reads fresh data
    const claimStatesRef = useRef(claimStates);
    claimStatesRef.current = claimStates;

    const handleClaimToggle = useCallback(async (item: Item) => {
        const state = claimStatesRef.current[item.itemId];

        if (!state || state.isPending || state.isLockedByOther) return;

        const isClaimed = state.claimId !== null;

        setClaimStates((prev) => ({
            ...prev,
            [item.itemId]: { ...prev[item.itemId], isPending: true },
        }));

        try {
            if (isClaimed) {
                await onDeleteClaim(state.claimId!);
                setClaimStates((prev) => ({
                    ...prev,
                    [item.itemId]: {
                        ...prev[item.itemId],
                        claimId: null,
                        isPending: false,
                        claimedByCount: Math.max(0, prev[item.itemId].claimedByCount - 1),
                    },
                }));
            } else {
                const newClaim = await onCreateClaim(item.itemId, currentUserId);
                setClaimStates((prev) => ({
                    ...prev,
                    [item.itemId]: {
                        ...prev[item.itemId],
                        claimId: newClaim.claimId,
                        isPending: false,
                        claimedByCount: prev[item.itemId].claimedByCount + 1,
                    },
                }));
            }
        } catch (err) {
            console.error("Failed to update claim: ", err);
            setClaimStates((prev) => ({
                ...prev,
                [item.itemId]: { ...prev[item.itemId], isPending: false },
            }));
        }
    }, [currentUserId, onCreateClaim, onDeleteClaim]);

    return (
        <div className="receipt-details-page">
            <h1>{receipt.name}</h1>

            <section>
                <h2>Invite Members</h2>
                <p>Scan the QR code below to join this receipt:</p>
                <QrCode url={receipt.joinUrl} />
                <button onClick={handleCopyUrl}>Copy URL</button>
                {copyFeedback && <p>{copyFeedback}</p>}
            </section>

            <section>
                <h2>Members</h2>
                <p>Group Leader: {receipt.groupLeaderId.name}</p>
                <ul>
                    {receipt.users.map((user) => (
                        <li key={user.userId}>{user.name}</li>
                    ))}
                </ul>
            </section>

            <section>
                <h2>Your Share</h2>
                <p>Subtotal: {formatCurrency(mySubtotal)}</p>
                <p>Tax: {formatCurrency(myTax)}</p>
                <p>Tip: {formatCurrency(myTip)}</p>
                <p><strong>Total: {formatCurrency(myTotal)}</strong></p>
            </section>

            <section>
                <h2>Items</h2>
                <ul>
                    {safeItems.map((item) => {
                        const state = claimStates[item.itemId] || { claimId: null, isPending: false, isLockedByOther: false, claimedByCount: 0 };
                        const isClaimed = state.claimId !== null;
                        const isDisabled = state.isPending || state.isLockedByOther;
                        const splitCount = state.claimedByCount;
                        const myShare = isClaimed && splitCount > 1
                            ? item.price / splitCount
                            : null;

                        return (
                            <li key={item.itemId}>
                                <input
                                    type="checkbox"
                                    checked={isClaimed}
                                    disabled={isDisabled}
                                    onChange={() => handleClaimToggle(item)}
                                />
                                <span>{item.name}</span>
                                <span>{formatCurrency(item.price)}</span>

                                {myShare !== null && (
                                    <span>(you pay {formatCurrency(myShare)})</span>
                                )}
                                {splitCount > 1 && (
                                    <span>Split {splitCount} ways</span>
                                )}
                                {state.isPending && <span>Saving...</span>}
                                {state.isLockedByOther && <span>🔒 Locked</span>}
                            </li>
                        );
                    })}
                </ul>
            </section>
        </div>
    );
}