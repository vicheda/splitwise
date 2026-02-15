"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation } from "@apollo/client/react";
import { GET_RECEIPT_ITEMS, GET_RECEIPT } from "@/graphql/queries/receipt";
import { UPDATE_RECEIPT } from "@/graphql/mutations/receipt";
import { Receipt } from "@/types/Receipt";
import { Item } from "@/types/Item";
import { FormField } from "@/components/molecules/form-field";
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

    // used only to run once 
    const [initialized, setInitialized] = useState(false);

    //
    // queries or mutations 
    //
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

    // router to help set up the mutation once the submit button is hit 
    const router = useRouter();

    const [updateReceipt, { loading: updating }] =
        useMutation(UPDATE_RECEIPT);


    //   
    // handlers 
    //
    // used for submitting the form 
    const handleSubmit = async (e: React.SubmitEvent) => {
        e.preventDefault();

        try {
            await updateReceipt({
                variables: {
                    receiptId,
                    name: form.name,
                },
            });

            router.push(`/receipt/${receiptId}`);
        } catch (err) {
            console.error("Failed to update receipt name:", err);
        }
    };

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
    if (
        !form.name &&
        receiptData?.getReceipt &&
        itemsData?.getReceiptItems
    ) {
        const receipt = receiptData.getReceipt;
        const items = itemsData.getReceiptItems;

        setForm({
            name: receipt.name,
            users: receipt.users.map((u) => u.userId),
            items: items.map((item) => ({
                id: item.itemId,
                name: item.name,
                price: item.price,
                })),
            });
        }


    const loading = receiptLoading || itemsLoading;
    const error = receiptError || itemsError;

    if (loading) return <p>Loading the receipt to edit!</p>
    if (error) return <p>Error in loading receipt to edit</p>

  return (
    <div>
        <h1>Edit Receipt {form.name}</h1>
        <form onSubmit={handleSubmit}>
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
            {/* */}
            {/* TODO: allow for updating this list in the backend, exposure of add/delete user from receipt */}
            {/* or need for update users in receipt is needed */}
            {/* */}
            <section>
                <h2>Receipt Members</h2>
                <UserChecklist
                    users={receiptData!.getReceipt.users}
                    selectedUsers={form.users}
                    onToggle={toggleUser}
                />
            </section>

            {/* */}
            {/* TODO: allow for manual editing of receipt items in case OCR messes up  */}
            {/* */}

            {/* submit form buttons */}
            <button
                type="submit"
                disabled={updating}
                className="mt-4 px-4 py-2 bg-black text-white rounded disabled:opacity-50"
            >
                {updating ? "Saving..." : "Submit"}
            </button>


        </form>
        

    </div>
  );
}
