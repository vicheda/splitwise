"use client"

import { Receipt } from '@/types/Receipt';
import { Item } from  '@/types/Item';

type ReceiptDetailsProps = {
    receipt: Receipt; 
    items: Item[];     
};

export default function ReceiptDetails({ receipt, items }: ReceiptDetailsProps) {
    return (
        <div className="receipt-details-page">
            {/* receipt name */}
            <h1>{receipt.name}</h1>

            {/* receipt members */}
            <section>
                <h2>Members</h2>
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
                <h2>Items</h2>
                <ul>
                    {items.map((item) => (
                        <li key={item.itemId}>{item.name}</li>
                    ))}
                </ul>
            </section>
        </div>
    );
};