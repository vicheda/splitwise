"use client"

import { Receipt } from '@/types/Receipt';
import { Item } from  '@/types/Item';
import {QrCode} from "../atoms/qr-code";
import {useState} from "react";

type ReceiptDetailsProps = {
    receipt: Receipt; 
    items: Item[];     
};

export default function ReceiptDetails({ receipt, items }: ReceiptDetailsProps) {
    const [copyFeedback, setCopyFeedback] = useState<string>("");

    const handleCopyUrl = () => {
        navigator.clipboard.writeText(receipt.joinUrl)
            .then(() => {
                setCopyFeedback("URL copied to clipboard!");
                setTimeout(() => setCopyFeedback(""), 3000); // clear feedback
            })
            .catch((err) => {
                console.error("Failed to copy URL: ", err);
                setCopyFeedback("Failed to copy URL. Please try again.");
                setTimeout(() => setCopyFeedback(""), 3000);
            });
    };

    return (
        <div className="receipt-details-page">
            {/* receipt name */}
            <h1>{receipt.name}</h1>

            {/* QR code invite members */}
            <section>
                <h2>Invite Members</h2>
                <p>Scan the QR code below to join this receipt:</p>
                <QrCode url={receipt.joinUrl} />
                {/* <p>{receipt.joinUrl}</p> */}
                <button onClick={handleCopyUrl}>Copy URL</button>
                {copyFeedback && <p>{copyFeedback}</p>}
            </section>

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