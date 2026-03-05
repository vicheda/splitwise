"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {FormField} from "@/components/molecules/form-field";
import {Button} from "@/components/atoms/button";

export default function JoinReceiptPage() {
    const router = useRouter();
    const [receiptUrl, setReceiptUrl] = useState("");
    const [error, setError] = useState("");
    
    const extractReceiptId = (url: string): string | null => {
        const trimmedUrl = url.trim();
        if (!trimmedUrl) return null;
        
        try {
            // expecting URL format: /receipt/join/{receiptId}
            const parsedUrl = new URL(trimmedUrl);
            const pathParts = parsedUrl.pathname.split("/").filter(Boolean);
            // look for "join" in the path and take the next segment as receiptId
            const joinIndex = pathParts.findIndex(part => part.toLowerCase() === "join");
            
            if (joinIndex !== -1 && joinIndex < pathParts.length - 1) {
                return pathParts[joinIndex + 1];
            }
        } catch (err) {
            // invalid URL
            console.warn("Invalid URL provided.");
        }
        return null;
    };


    const handleJoin = async () => {
        const extractedId = extractReceiptId(receiptUrl);
        if (!extractedId) {
            setError("Please enter a valid receipt URL.");
            return;
        }
        setError("");
        router.push(`/receipt/join/${extractedId}`);
    };

    return (
        <div className="min-h-screen bg-gray-050 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white rounded-lg shadow-md p-6">
                <h1 className="text-2xl font-bold mb-4">Join Receipt</h1>
                <p className="mb-4">Paste the receipt URl you want to join...</p>
                <FormField
                    label="Receipt URL"
                    value={receiptUrl}
                    onChange={(val) => setReceiptUrl(val)}
                    placeholder="Enter receipt URL"
                    id="receipt-url"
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