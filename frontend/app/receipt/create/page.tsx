"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/atoms/button";
import { FormField } from "@/components/molecules/form-field";
import { InstructionCard } from "@/components/molecules/instruction-card";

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

        setLoading(true);
        setError("");
        // show skeleton
        // sessionStorage.setItem(
        //     "receiptDraft",
        //     JSON.stringify({
        //         name,
        //         processing: true
        //     })
        // );
        
        // process OCR in the background
        // (async () => {
            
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
                        jobId: ocrData.job_id,
                        // ...ocrData,
                        processing: true
                    })
                );
                
                router.push("/receipt/create/details");

            } catch (err) {
                console.error("Upload error:", err);
                setError("Failed to process receipt image. Please try again or enter details manually.");
                // proceedToDetails(); // without OCR data, allow manual entry
            } finally {
                setLoading(false);
            }
    };

    return (
        <InstructionCard title="Upload Receipt" backHref="/">

                <section className="flex flex-col gap-4 mb-6">
                    <FormField
                        label="Receipt Name"
                        value={name}
                        onChange={setName}
                        type = "input"
                        placeholder="i.e. Dinner with friends"
                        id="receipt-name"
                    />
                    {error && <p className="text-red-500">{error}</p>}
                </section>
                
                <section className="flex flex-col gap-4">
                    <div className="flex flex-col items-center gap-2">
                        <label className={`w-full ${!name.trim() ? "opacity-50 pointer-events-none" : ""}`}>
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
                                className="w-full"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                Upload receipt image
                            </Button>
                        </label>
                    
                        <Button variant="primary" className="w-full" onClick={() => {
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
                </section>
        </InstructionCard>
    );
}