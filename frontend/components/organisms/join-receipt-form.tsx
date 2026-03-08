"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@apollo/client/react";
import { ADD_USER_TO_RECEIPT } from "@/graphql/mutations/receipt";
import { GET_RECEIPTS_BY_USER, GET_RECEIPT } from "@/graphql/queries/receipt";
import { Button } from "@/components/atoms/button";
import { InstructionCard } from "@/components/molecules/instruction-card";
import {Label} from "@/components/atoms/label";
type ReceiptFormProps = {
    receiptId: string;
};

export default function JoinReceiptForm({ receiptId }: ReceiptFormProps) {
    const router = useRouter(); // redirect to "/" after you confirm to join a receipt 
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    // grab the current user ID from session storage
    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            const parsed = JSON.parse(storedUser);
            setCurrentUserId(parsed.id);
        }
    }, []);

    // mutation for joining a receipt from GraphQL backend
    const [joinReceipt, { loading }] = useMutation(ADD_USER_TO_RECEIPT);

    // handles joining the receipt upon clicking the confirm button
    const handleSubmit = async () => {
        if (!currentUserId) {
            router.push("/");
            return;
        }

        try {
            setError(null); // clear any previous errors
            await joinReceipt({
                variables: {
                    receiptId, 
                    userId: currentUserId,
                },
                refetchQueries: [
                    // refetch the joining user's receipt list
                    { query: GET_RECEIPTS_BY_USER, variables: { userId: currentUserId } },
                    // refetch this specific receipt (in case leader is viewing it)
                    { query: GET_RECEIPT, variables: { receiptId } },
                    // refetch any active instances of the group leader's receipt list
                    "GetReceiptsByGroupLeader"
                ],
                awaitRefetchQueries: true,
            });

            // set flag to trigger refetch on home page
            sessionStorage.setItem("joiningReceipt", "true");

            // redirect to home page, you should see the new receipt in the homepage
            router.push("/");
        } catch (err: any) {
            // extract and display the error message from GraphQL error response
            const errorMessage = err?.graphQLErrors?.[0]?.message || err?.message || "Failed to join receipt.";
            setError(errorMessage);
        }
    }

    return (
        <InstructionCard
            title="Join Lobby"
            backHref="/receipt/join"
            description="You are about to join receipt ID:"
        >
                <p className="font-mono text-sm break-all rounded-md border border-[var(--border)] p-2">{receiptId}</p>

                {error && <Label>{error}</Label>}
                <div className="flex gap-3">
                    <Button onClick={handleSubmit} className="flex-1" disabled={loading || !currentUserId}>
                        {loading ? "Joining..." : "Confirm Join"}
                    </Button>
                    <Button onClick={() => router.push("/")} variant="secondary" className="flex-1">
                        Cancel
                    </Button>
                </div>
        </InstructionCard>
    );
}