"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@apollo/client/react";
import { ADD_USER_TO_RECEIPT } from "@/graphql/mutations/receipt";
import { Button } from "@/components/atoms/button";

type ReceiptFormProps = {
  receiptId: string;
};

export default function JoinReceiptForm({ receiptId }: ReceiptFormProps) {
    const router = useRouter(); // redirect to "/" after you confirm to join a receipt 
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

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
        console.log("BUTTON CLICKED");
        if (!currentUserId) {
            console.log("no user id")
            router.push("/");
        }

        console.log("current user ID: ", currentUserId);
        console.log("current receipt ID: ", receiptId);

        await joinReceipt({
            variables: {
                receiptId, 
                userId: currentUserId,
            },
        });

        // redirect to home page, you should see the new receipt in the homepage
        router.push("/");
    }

    return (
        <div>
            <h1>Join Receipt</h1>
            {/* temporary for now */}
            <h2>Joining receipt with ID: {receiptId}</h2> 

            <Button onClick={handleSubmit}>
                {loading ? "Joining..." : "Confirm Join"}
            </Button>
        </div>
    );
}