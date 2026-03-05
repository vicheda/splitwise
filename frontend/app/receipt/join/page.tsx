"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {FormField} from "@/components/molecules/form-field";
import {Button} from "@/components/atoms/button";
import { InstructionCard } from "@/components/molecules/instruction-card";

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
        <InstructionCard
            title="Join Receipt"
            backHref="/"
            description="Paste the receipt URL to join..."
        >

                <FormField
                    label="Receipt URL"
                    value={receiptUrl}
                    onChange={(val) => setReceiptUrl(val)}
                    placeholder="https://.../receipt/join/abc123"
                    id="receipt-url"
                    required
                    error={error}
                />

                <div className="flex gap-3">
                    <Button className="flex-1" onClick={handleJoin}>Join Lobby</Button>
                    <Button onClick={() => router.push("/")} variant="secondary" className="flex-1">Cancel</Button>
                </div>
        </InstructionCard>
    );
}