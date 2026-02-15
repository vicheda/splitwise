import { Receipt } from "@/types/Receipt";

interface ReceiptCardProps {
  receipt: Receipt;
  onClick?: (receiptId: string) => void;
}

export function ReceiptCard({ receipt, onClick }: ReceiptCardProps) {
    const totalAmount = receipt.subtotal + receipt.tax + receipt.tip;
    return (
        <div className="receipt-card" onClick={() => onClick && onClick(receipt.receiptId)}>
            <div className="receipt-card-header">
                <h3 className="receipt-card-title">{receipt.name}</h3>
                <span className="receipt-total">Total: ${totalAmount.toFixed(2)}</span>
            </div>
            <div className="receipt-card-body">
                <p>Subtotal: ${receipt.subtotal.toFixed(2)}</p>
                <p>Tax: ${receipt.tax.toFixed(2)}</p>
                <p>Tip: ${receipt.tip.toFixed(2)}</p>
            </div>
            <div className="receipt-card-footer">
                <p>Group Leader: {receipt.groupLeaderId.name}</p>
                <p>Participants: {receipt.users.map(user => user.name).join(", ")}</p>
            </div>
        </div>
    );
}