"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation } from "@apollo/client/react";
import { GET_RECEIPT } from "@/graphql/queries/receipt";
import { UPDATE_RECEIPT } from "@/graphql/mutations/receipt";
import { Receipt } from "@/types/Receipt";
import { Item } from "@/types/Item";
import { FormField } from "@/components/molecules/form-field";
import { Button } from "@/components/atoms/button";
import Link from "next/link";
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


    if (users.length === 0) {
        setUsers(receipt.users.map((u) => u.userId));
    }

    //   
    // handlers 
    //
    // used for submitting the form 
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            // handle updating the receipt name 
            await updateReceipt({
                variables: {
                    receiptId,
                    name: name,
                    users: users,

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
        <div className="mx-auto max-w-[900px] px-5 pt-8 pb-10">
            <div className="flex flex-col gap-5 rounded-xl border border-[var(--border)] p-5">
                <header className="flex flex-col gap-2">
                    <Link href={`/receipt/${receiptId}`} className="text-sm text-gray-500 mb-2">Go back</Link>
                    <h1 className="text-2xl font-bold">Edit Receipt: {receipt.name}</h1>
                </header>
                <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                    {/* receipt name  */}
                    <section className="flex flex-col gap-3">
                        <FormField
                            label="Receipt Name"
                            value={name}
                            id="receipt-name"
                            onChange={setName}
                            type="input"
                            placeholder="Receipt name"
                        />
                    </section>

                    {/* receipt members */}
                    <section className="flex flex-col gap-3">
                        <h2 className="text-base font-semibold">Receipt Members</h2>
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
                    <div className="actions">
                        <Button
                            variant="primary"
                            type="submit"
                            disabled={updating}
                        >
                            {updating ? "Saving..." : "Submit"}
                        </Button>
                    </div>

                </form>
            </div>
        </div>
    );
}
