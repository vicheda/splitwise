"use client"

import { Receipt } from '@/types/Receipt';
import { Item } from '@/types/Item';
import { Claim } from '@/types/Claim';
import { Button } from "../atoms/button";
import { QrCode } from "../atoms/qr-code";
import { useState, useCallback, useEffect } from "react";
import Link from "next/link";

type ReceiptDetailsProps = {
    receipt: Receipt;
    items: Item[];
    currentUserId: string;
    lockedItemIds: Set<string>;
    activeUsers: { id: string, name: string }[];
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

function formatDate(dateStr: string | null) {
    if (!dateStr) return null;
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    }).format(date);
}

export default function ReceiptDetails({
    receipt,
    items,
    currentUserId,
    lockedItemIds,
    initialClaims,
    onCreateClaim,
    onDeleteClaim,
    activeUsers
}: ReceiptDetailsProps) {
    const [copyFeedback, setCopyFeedback] = useState<string>("");
    const [pendingId, setPendingId] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const isGroupLeader = receipt.groupLeaderId.userId === currentUserId;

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
    const mySubtotal = items.reduce((sum, item) => {
        const myClaim = initialClaims.find(c => c.itemId === item.itemId);
        if (!myClaim) return sum;

        // Level 2 Concurrency: If 2 people claim, price is split.
        // We use item.numClaims which comes from your DB via the items prop.
        const totalClaimsOnItem = item.numClaims || 1;
        return sum + (item.price / totalClaimsOnItem);
    }, 0);

    // Tax and tip are proportional to the user's share of all items
    const allItemsTotal = items.reduce((sum, item) => sum + Number(item.price), 0);
    const proportion = allItemsTotal > 0 ? mySubtotal / allItemsTotal : 0;
    const myTax = receipt.tax * proportion;
    const myTip = receipt.tip * proportion;
    const myTotal = mySubtotal + myTax + myTip;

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
        } catch (err) {
            console.error("Mutation failed! Check your backend logs:", err);
            setErrorMessage("Something went wrong. Please refresh the page and try again."); // ← add this

        } finally {
            setPendingId(null);
        }
    };

    return (
        <div className="max-w-3xl mx-auto p-4">
            
            {/* ── Error popup ── */}

            {errorMessage && (

                <div

                    role="alert"

                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"

                >

                    <div className="bg-white rounded-xl shadow-lg p-6 max-w-sm w-full mx-4 flex flex-col gap-4 text-center">

                        <h2 className="text-lg font-semibold text-red-600">Something went wrong</h2>

                        <p className="text-sm text-gray-600">{errorMessage}</p>

                        <div className="flex gap-3 justify-center">

                            <Button onClick={() => window.location.reload()}>Refresh</Button>

                            <Button onClick={() => setErrorMessage(null)}>Dismiss</Button>

                        </div>

                    </div>

                </div>

            )}

            {/* active users */}
            <div className="fixed top-4 right-4 bg-white shadow-lg rounded-lg border border-gray-200 p-3 min-w-[150px] z-40">
                <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 border-b pb-1">
                    Viewing Now
                </h3>
                <ul className="space-y-1.5 m-0 p-0 list-none">
                    {activeUsers
                        .slice()
                        .sort((a, b) => {
                            if (a.id === currentUserId) return -1;
                            if (b.id === currentUserId) return 1;
                            return a.name.localeCompare(b.name);
                        })
                        .map(user => (
                            <li key={user.id} className="flex items-center gap-2 text-sm text-gray-700">
                                {/* Blinking green dot */}
                                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                                {user.id === currentUserId ? "You" : user.name}
                            </li>
                        ))}
                    {activeUsers.length === 0 && (
                        <li className="text-sm text-gray-400">Just you</li>
                    )}
                </ul>
            </div>

            {/* receipt name */}
            <header className="flex flex-col gap-4">
                <Link href="/" className="back-link">Go back</Link>
                <h1 className="receipt-name">{receipt.name}</h1>
                {receipt.receiptDate && (
                    <p className="text-sm text-gray-500 -mt-2">
                        {formatDate(receipt.receiptDate)}
                    </p>
                )}
            </header>

            {/* QR code invite members */}
            {isGroupLeader && (
            <section className="bg-white rounded-lg p-4 my-6 border border-[var(--border)]">
                <h2 className="text-lg font-semibold">Invite Members</h2>
                <p className="text-sm text-gray-500">Scan the QR code below to join this receipt:</p>
                <div className="flex justify-center py-5">
                    <QrCode url={receipt.joinUrl} />
                </div>
                <Button onClick={handleCopyUrl} className="w-full">
                    {copyFeedback || "Copy URL"}
                </Button>
            </section>
            )}

            {/* receipt members */}
            <section className="bg-white rounded-lg p-4 my-6 border border-[var(--border)]">
                <h2 className="text-lg font-semibold">Members</h2>
                <p className="m-0 text-sm text-gray-900 font-medium py-2">Group Leader: {receipt.groupLeaderId.name}</p>
                <ul className="list-none p-0 m-0 flex flex-col gap-2">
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
                <div className="flex justify-between items-center border-t border-[var(--border)] mt-4 pt-4">
                    <p className="text-lg font-bold">Total: {formatCurrency(myTotal)}</p>
                </div>
            </section>

            {/* receipt items with claims */}
            <section className="bg-white rounded-lg p-4 my-6 border border-[var(--border)]">
                <h2 className="text-lg font-semibold">Items</h2>
                <ul className="list-none p-0 m-0 flex flex-col gap-3">
                    {items.map((item) => {
                        const myClaim = initialClaims.find(c => c.itemId === item.itemId);
                        const isClaimedByMe = !!myClaim;
                        const isSaving = pendingId === item.itemId;
                        const isLockedByOther = lockedItemIds.has(item.itemId); // ← add this

                        return (
                            <li key={item.itemId} className="flex items-center justify-between gap-2">
                                <input
                                    type="checkbox"
                                    checked={isClaimedByMe}
                                    disabled={isSaving || isLockedByOther}
                                    onChange={() => handleClaimToggle(item)}
                                />
                                <strong style={{ margin: '0 10px' }}>{item.name}</strong>
                                <span>{formatCurrency(item.price)}</span>

                                <span style={{ marginLeft: '15px', color: '#666', fontSize: '0.9em' }}>
                                    {/* Level 2: Real-time Concurrency Proof */}
                                    {item.numClaims} {item.numClaims === 1 ? 'claim' : 'claims'} total
                                </span>

                                {isSaving && <span style={{ marginLeft: '10px' }}>Saving...</span>}
                                {isLockedByOther && <span className="text-yellow-600 text-sm">Locked...</span>}
                            </li>
                        );
                    })}
                </ul>
            </section>
        </div>
    );
}