"use client";

import { useQuery } from "@apollo/client/react";
import { GET_RECEIPT_ITEMS, GET_RECEIPT } from "@/graphql/queries/receipt";
import { Receipt } from "@/types/Receipt";
import { Item } from "@/types/Item";
import { FormField } from "@/components/molecules/form-field";
import { useState } from "react";
import UserChecklist from "../molecules/member-checklist";

type ReceiptQuery = {
    getReceipt: Receipt;
};

type ReceiptItemsQuery = {
    getReceiptItems: Item[]; 
}


export default function EditReceipt({
  receiptId,
}: {
  receiptId: string;
}) {
    // use useState for form data
    const [form, setForm] = useState({
        name: "",
        users: [] as string[],
        items: [] as {
            id: string;
            name: string;
            price: string;
        }[],
    });

    // used only to run useeffect once data is retrieved
    const [initialized, setInitialized] = useState(false);

    // used for retrieving receipt data and items data 
    const {
        data: receiptData,
        loading: receiptLoading,
        error: receiptError,
    } = useQuery<ReceiptQuery>(GET_RECEIPT, {
        variables: { receiptId },
    });

    const {
        data: itemsData,
        loading: itemsLoading,
        error: itemsError,
    } = useQuery<ReceiptItemsQuery>(GET_RECEIPT_ITEMS, {
        variables: { receiptId },
    });

    // used for editing users who are a part of the receipt 
    const toggleUser = (userId: string) => {
        setForm((prev) => ({
        ...prev,
        users: prev.users.includes(userId)
            ? prev.users.filter((id) => id !== userId)
            : [...prev.users, userId],
        }));
    };

    // only initialize the form details once 
    if (!initialized &&receiptData?.getReceipt && itemsData?.getReceiptItems) {
        const receipt = receiptData.getReceipt;
        const items = itemsData.getReceiptItems;

        setForm({
            name: receipt.name, 
            users: receipt.users.map((u) => u.userId),
            items: items.map((item) => ({
                id: item.itemId, 
                name: item.name, 
                price: item.price
            }))
        })

        setInitialized(true);
    }

    const loading = receiptLoading || itemsLoading;
    const error = receiptError || itemsError;

    if (loading) return <p>Loading the receipt to edit!</p>
    if (error) return <p>Error in loading receipt to edit</p>

  return (
    <div>
        <h1>Edit Receipt {form.name}</h1>
        <form>
            {/* receipt name  */}
            <FormField 
                label="Receipt Name" 
                value={form.name} 
                id="receipt-name"
                onChange={(value) =>
                    setForm({ ...form, name: value })
                }
            />

            {/* receipt members */}
            <section>
                <h2>Receipt Members</h2>
                <UserChecklist
                    users={receiptData!.getReceipt.users}
                    selectedUsers={form.users}
                    onToggle={toggleUser}
                />
            </section>


        </form>
        

    </div>
  );
}
