"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/atoms/button";
import { FormField } from "@/components/molecules/form-field";

export default function CreateReceiptPage() {
    const router = useRouter();
    const [name, setName] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const fileInputRef = useRef<HTMLInputElement>(null);

    // proceed to details page
    const proceedToDetails = (ocrData?: { totals: any; items: any[]}) => {
        sessionStorage.setItem("receiptDraft",
            JSON.stringify({
                name,
                ...(ocrData ?? {}) // if ocrData is provided, include it in the draft
            })
        );
        router.push("/receipt/create/details");
    };
    
    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!name.trim()) {
            setError("Please enter a name for the receipt before uploading.");
            return;
        }
        setError("");
        // show skeleton
        sessionStorage.setItem(
            "receiptDraft",
            JSON.stringify({
                name,
                processing: true
            })
        );

        router.push("/receipt/create/details");
        
        // process OCR in the background
        (async () => {
            
            try {
                const formData = new FormData();
                formData.append("receiptImage", file);

                const response = await fetch("http://localhost:8000/scan/", {
                    method: "POST",
                    body: formData,
                });

                if (!response.ok) {
                    throw new Error("Failed to parse receipt. Please try again.");
                }
                // expecting { text: string, totals: {...}, items: [{name, price}, ...] }
                const ocrData = await response.json();

                sessionStorage.setItem(
                    "receiptDraft",
                    JSON.stringify({
                        name,
                        ...ocrData,
                        processing: false
                    })
                );
            } catch (err) {
                setError("Failed to process receipt image. Please try again or enter details manually.");
                // proceedToDetails(); // without OCR data, allow manual entry
            } finally {
                setLoading(false);
            }
        })();
    };

    return (
        <div className="upload-receipt-page">
            <h1>New Receipt</h1>
            <FormField
                label="Receipt Name"
                value={name}
                onChange={setName}
                type = "input"
                placeholder="i.e. Dinner with friends"
                id="receipt-name"
            />

            {error && <p>{error}</p>}
            
            <div className="actions">
                <label className={!name.trim() ? "opacity-50 pointer-events-none" : ""}>
                    <input 
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUpload}
                        className="hidden"
                        disabled={!name.trim()}
                    />
                    <Button 
                        variant="secondary" 
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        Upload receipt image
                    </Button>
                </label>
                
                <Button variant="primary" onClick={() => {
                    if (!name.trim()) {
                        setError("Please enter a name for the receipt before proceeding.");
                        return;
                    }
                    setError("");
                    proceedToDetails();
                }}>
                    Enter Manually
                </Button>
            </div>
        </div>
    );
}