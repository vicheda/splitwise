"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation } from "@apollo/client/react";
import { GET_RECEIPT } from "@/graphql/queries/receipt";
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
    const [name, setName] = useState("");
    const [users, setUsers] = useState<string[]>([]);
    const [receiptDate, setReceiptDate] = useState("");

    // router to help set up the mutation once the submit button is hit 
    const router = useRouter();

    //
    // queries or mutations 
    //
    // used for retrieving receipt data
    const {
        data: receiptData,
        loading: receiptLoading,
        error: receiptError,
    } = useQuery<ReceiptQuery>(GET_RECEIPT, {
        variables: { receiptId },
    });

    const [updateReceipt, { loading: updating }] =
        useMutation(UPDATE_RECEIPT);

    if (receiptLoading) return <p>Loading the receipt to edit!</p>
    if (receiptError) return <p>Error in loading receipt to edit</p>

    // initialize once for render
    const receipt = receiptData!.getReceipt;
    if (!name) {
        setName(receipt.name);
    }
    if (!receiptDate && receipt.receiptDate) {
        // convert ISO string to datetime format
        const d = new Date(receipt.receiptDate);
        const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        setReceiptDate(local);
    }

    if (users.length === 0) {
        setUsers(receipt.users.map((u) => u.userId));
    }

    //   
    // handlers 
    //
    // used for submitting the form 
    const handleSubmit = async (e: React.SubmitEvent) => {
        e.preventDefault();

        try {
            // handle updating the receipt name 
            await updateReceipt({
                variables: {
                    receiptId,
                    name: name,
                    users: users,
                    receiptDate: receiptDate ? new Date(receiptDate).toISOString() : null,
                },
                refetchQueries: [ // update the receipt name when router pushes back to /receipt/receiptid 
                    {
                        query: GET_RECEIPT,
                        variables: { receiptId },
                    },
                ],
            });

            router.push(`/receipt/${receiptId}`);
        } catch (err) {
            console.error("Failed to update receipt name:", err);
        }
    };

    // used for editing users who are a part of the receipt 
    const toggleUser = (userId: string) => {
        setUsers((prev) =>
            prev.includes(userId)
                ? prev.filter((id) => id !== userId)
                : [...prev, userId]
        );
    };

    return (
        <div>
            <h1>Edit Receipt {receipt.name}</h1>
            <form onSubmit={handleSubmit}>
                {/* receipt name  */}
                <FormField
                    label="Receipt Name"
                    value={name}
                    id="receipt-name"
                    onChange={setName}
                />

                {/* receipt date */}
                <section>
                    <label htmlFor="receipt-date" className="text-sm font-medium">Receipt Date & Time</label>
                    <input
                        id="receipt-date"
                        type="datetime-local"
                        value={receiptDate}
                        onChange={(e) => setReceiptDate(e.target.value)}
                        className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                    />
                </section>

                {/* receipt members */}
                <section>
                    <h2>Receipt Members</h2>
                    <UserChecklist
                        users={receiptData!.getReceipt.users}
                        selectedUsers={users}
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
