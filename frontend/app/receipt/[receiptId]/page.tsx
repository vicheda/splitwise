"use client";

import { use } from "react";
import ReceiptDetails from "@/components/organisms/ReceiptDetails";
import Link from "next/link";
import { useQuery } from "@apollo/client/react";
import { GET_RECEIPT, GET_RECEIPT_ITEMS } from "@/graphql/queries/receipt";
import { Receipt } from "@/types/Receipt";
import { Item } from "@/types/Item";

type ReceiptQuery = {
  getReceipt: Receipt;
};

type ReceiptItemsQuery = {
  getReceiptItems: Item[];
};


export default function ReceiptDetailsPage({
    params,
}: {
    params: Promise<{ receiptId: string }>;
}) {
    // retrieve receipt id from the path parameter
    const { receiptId } = use(params);

    // retrieve receipt details and items from queries
    const receiptQuery = useQuery<ReceiptQuery>(GET_RECEIPT, {
        variables: { receiptId },
    });

    const itemsQuery = useQuery<ReceiptItemsQuery>(GET_RECEIPT_ITEMS, {
        variables: { receiptId },
    });

    //
    // TODO: replace temporary loading state w/ UI streaming
    //
    if (receiptQuery.loading || itemsQuery.loading) {
        return <p>Loading receipt and receipt items!</p>;
    }

    // in case of error, temporary until we decide how to handle this 
    if (receiptQuery.error || itemsQuery.error) {
        console.log(receiptQuery.error)
        console.log(itemsQuery.error)
        return <p>Error loading receipt details.</p>;
    }

    // if data is null
    if (!receiptQuery.data?.getReceipt) {
        return <p>Receipt not found.</p>;
    }
    if (!itemsQuery.data?.getReceiptItems) {
        return <p>Receipt items not found.</p>;
    }

    return (
    <div className="flex flex-col">
            <Link href="/">Go back</Link>
            <ReceiptDetails
                receipt={receiptQuery.data.getReceipt}
                items={itemsQuery.data.getReceiptItems}
            />
        </div>
    );
}