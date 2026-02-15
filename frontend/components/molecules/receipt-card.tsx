import { Receipt } from "@/types/Receipt";

interface ReceiptCardProps {
  receipt: Receipt;
  onClick?: (receiptId: string) => void;
}

export function ReceiptCard({ receipt, onClick }: ReceiptCardProps) {
    const subtotal = Number(receipt.subtotal);
    const tax = Number(receipt.tax);
    const tip = Number(receipt.tip);

    const totalAmount = subtotal + tax + tip;

    return (
        <div className="receipt-card" onClick={() => onClick && onClick(receipt.receiptId)}>
            <div className="receipt-card-header">
                <h3 className="receipt-card-title">{receipt.name}</h3>
                <span className="receipt-total">Total: ${totalAmount.toFixed(2)}</span>
            </div>
            <div className="receipt-card-body">
                <p>Subtotal: ${subtotal.toFixed(2)}</p>
                <p>Tax: ${tax.toFixed(2)}</p>
                <p>Tip: ${tip.toFixed(2)}</p>
            </div>
            <div className="receipt-card-footer">
                <p>Group Leader: {receipt.groupLeaderId.name}</p>
                <p>Participants: {receipt.users.map(user => user.name).join(", ")}</p>
            </div>
        </div>
    );
}