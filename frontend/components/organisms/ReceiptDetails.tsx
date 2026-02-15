"use client"

import { useMutation } from '@apollo/client/react';
import { useRouter } from 'next/navigation';
import { Receipt } from '@/types/Receipt';
import { Item } from  '@/types/Item';
import { DELETE_RECEIPT } from '@/graphql/mutations/receipt';
import { GET_RECEIPTS_BY_USER } from '@/graphql/queries/receipt';

type ReceiptDetailsProps = {
    receipt: Receipt; 
    items: Item[];     
};

export default function ReceiptDetails({ receipt, items }: ReceiptDetailsProps) {
    const router = useRouter();

    const [deleteReceipt, { loading: deleting }] =
        useMutation(DELETE_RECEIPT);

    return (
        <div>
            {/* receipt name */}
            <h1>{receipt.name}</h1>

            {/* edit and delete buttons */}
            <section>
                <a href={`/receipt/edit/${receipt.receiptId}`}>Edit</a>
                {/* asks user to confirm deleting the receipt */}
                <button
                    onClick={async () => {
                          if (!confirm("Delete this receipt?")) return;

                          try {
                            await deleteReceipt({
                                variables: {
                                    receiptId: receipt.receiptId
                                },
                                refetchQueries: [ // update the receipt name when router pushes back to /receipt/receiptid 
                                    {
                                        query: GET_RECEIPTS_BY_USER,
                                        variables: { userId: "80f6cc81-aec4-47ae-9227-83f79d2f8ab6" },
                                    },                                  
                                ],
                                awaitRefetchQueries: true,
                            });

                            // redirect after deletion
                            router.push("/");
                          } catch(err) {
                            console.error("Error in deleting post: ", err);
                          }
                      }}
                >
                    {deleting ? "Currently deleting!" : "Delete" }
                </button>

                
            </section>

            {/* receipt members */}
            <section>
                <h2>List of Members</h2>
                <p>Group Leader: {receipt.groupLeaderId.name}</p>
                <ul>
                    {receipt.users.map((user) => (
                        <li key={user.userId}>{user.name}</li>
                    ))}
                </ul>
            </section>

            {/* receipt items */}
            {/* */}
            {/* TODO: link this with claims */}
            {/* */}
            <section>
                <h2>List of Items</h2>
                <ul>
                    {items.map((item) => (
                        <li key={item.itemId}>{item.name}</li>
                    ))}
                </ul>
            </section>

        </div>
    )
};