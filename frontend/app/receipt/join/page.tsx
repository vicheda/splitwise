"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {FormField} from "@/components/molecules/form-field";
import {Button} from "@/components/atoms/button";

export default function JoinReceiptPage() {
    const router = useRouter();
    const [receiptId, setReceiptId] = useState("");
    const [error, setError] = useState("");
    
    const handleJoin = async () => {
        if (!receiptId.trim()) {
            setError("Please enter a valid receipt ID.");
            return;
        }
        setError("");
        router.push(`/receipt/join/${receiptId.trim()}`);
    };

    return (
        <div className="min-h-screen bg-gray-050 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white rounded-lg shadow-md p-6">
                <h1 className="text-2xl font-bold mb-4">Join Receipt</h1>
                <p className="mb-4">Enter the receipt ID you want to join...</p>
                <FormField
                    label="Receipt ID"
                    value={receiptId}
                    onChange={(val) => setReceiptId(val)}
                    placeholder="Enter receipt ID"
                    id="receipt-id"
                    required
                    error={error}
                />
            {/* buttons */}
            <div className="flex gap-3 mt-6">
                <Button className="flex-1" onClick={handleJoin}>Join</Button>
                <Button onClick={() => router.push("/")} variant="secondary" className="flex-1">Back</Button>
            </div>
        </div>
    </div>
);
}