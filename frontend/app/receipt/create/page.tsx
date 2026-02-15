"use client";

import { use } from "react";
import { useState } from "react";
import Link from "next/link";
import { useMutation } from "@apollo/client/react";
import { CREATE_RECEIPT } from "@/graphql/mutations/receipt";
import { Input } from "@/components/atoms/input";
import { FormField } from "@/components/molecules/form-field";
import { Button } from "@/components/atoms/button";
import { Receipt } from "@/types/Receipt";
import { Item } from "@/types/Item";
import { parse } from "path";


export default function CreateReceiptPage() {
    const [subtotal, setSubtotal] = useState("");
    const [tax, setTax] = useState("");
    const [tip, setTip] = useState("");
    const [name, setName] = useState("");

    type CreateReceiptVars = {
        groupLeaderId: string;
        name: string;
        items: Item[]; // For simplicity, we're not adding items during receipt creation in this example
        subtotal: number;
        tax: number;
        tip: number;
        receiptImageUrl: string;
    };

    type CreateReceiptResult = {
        createReceipt: {
            id: string;
            name: string;
        };
    };


    const [createReceipt, { data, loading, error }] = useMutation<CreateReceiptResult, CreateReceiptVars>(CREATE_RECEIPT);
    
    const handleCreate = async () => {
        try {
            const groupLeaderId = "17260ddb-1642-4ce3-a7eb-a1c2cce94045";
            const response = await createReceipt({
                variables: {
                    groupLeaderId,
                    name,
                    items: [], // For simplicity, we're not adding items during receipt creation in this example
                    subtotal: parseFloat(subtotal),
                    tax: parseFloat(tax),
                    tip: parseFloat(tip),
                    receiptImageUrl: "https://example.com/receipt.jpg" // Placeholder image URL
                }
            });
            console.log("Receipt created:", response.data?.createReceipt);
        } catch (err) {
            console.error("Error creating receipt:", err);
        }
    };
    
    return (
        <div>
            <Link href="/">Go back</Link>
            <FormField
                label="Create Receipt"
                value={name}
                onChange={setName}
                type="input"
                placeholder="Enter receipt name"
                id="receipt-name"
            />
            <FormField
                label="Subtotal"
                value={subtotal}
                onChange={setSubtotal}
                type="input"
                placeholder="Enter subtotal amount"
                id="receipt-subtotal"
            />
            <FormField
                label="Tax"
                value={tax}
                onChange={setTax}
                type="input"
                placeholder="Enter tax amount"
                id="receipt-tax"
            />
            <FormField
                label="Tip"
                value={tip}
                onChange={setTip}
                type="input"
                placeholder="Enter tip amount"
                id="receipt-tip"
            />
            <Button onClick={handleCreate}>Create</Button>
        </div>
    );
}