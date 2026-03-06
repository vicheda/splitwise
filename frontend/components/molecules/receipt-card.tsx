import { Receipt } from "@/types/Receipt";
import { useMutation } from "@apollo/client/react";
import { useRouter } from "next/navigation";
import { DELETE_RECEIPT } from "@/graphql/mutations/receipt";
import { GET_RECEIPTS_BY_USER } from "@/graphql/queries/receipt";
import { LoadingSkeleton } from "./loading-skeleton";
interface ReceiptCardProps {
    receipt: Receipt;
    currentUserId: string;
    onClick?: (receiptId: string) => void;
}

export function ReceiptCard({ receipt, currentUserId, onClick }: ReceiptCardProps) {
    const router = useRouter();
    const subtotal = Number(receipt.subtotal);
    const tax = Number(receipt.tax);
    const tip = Number(receipt.tip);

    const totalAmount = subtotal + tax + tip;

    const isGroupLeader = receipt.groupLeaderId.userId === currentUserId;

    // mutation for deleting receipt
    const [deleteReceipt, { loading: deleting }] =
        useMutation(DELETE_RECEIPT);

    // handle edit and delete actions without triggering the onClick for the card
    const handleEdit = (e: React.MouseEvent) => {
        e.stopPropagation(); // prevent triggering onClick for the card
        router.push(`/receipt/edit/${receipt.receiptId}`);
    };

    const handleDelete = async (e: React.MouseEvent) => {
        e.stopPropagation(); // prevent triggering onClick for the card

        if (!confirm("Delete this receipt?")) return;

        try {
            await deleteReceipt({
                variables: {
                    receiptId: receipt.receiptId
                },
                refetchQueries: [ // update the receipt name when router pushes back to /receipt/receiptid 
                    {
                        query: GET_RECEIPTS_BY_USER,
                        variables: { userId: currentUserId },
                    },
                ],
                awaitRefetchQueries: true,
            });

            // redirect after deletion
            router.push("/");
        } catch (err) {
            console.error("Error in deleting post: ", err);
        }
    };
    // show skeleton when deleting
    if (deleting) {
        return <LoadingSkeleton />;
    }

    return (
        <div className="receipt-card relative" onClick={() => onClick && onClick(receipt.receiptId)}>

            {/* star icon only shows up if you are a group leader */}
            {isGroupLeader && (
                <div className="absolute top-3 right-3">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="#facc15"
                        width="20"
                        height="20"
                    >
                        <path d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 22 
                                 12 18.56 5.82 22 7 14.14 2 9.27 
                                 9.1 8.26 12 2z" />
                    </svg>
                </div>
            )}

            <div className="receipt-card-header">
                <h3 className="receipt-card-title">{receipt.name}</h3>
                <span className="receipt-total">Total: ${totalAmount.toFixed(2)}</span>
            </div>
            {receipt.receiptDate && (
                <p className="text-xs text-gray-400 px-0 mt-1 mb-0">
                    {new Date(receipt.receiptDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
            )}
            <div className="receipt-card-body">
                <p>Subtotal: ${subtotal.toFixed(2)}</p>
                <p>Tax: ${tax.toFixed(2)}</p>
                <p>Tip: ${tip.toFixed(2)}</p>
            </div>
            <div className="receipt-card-footer">
                <p>Group Leader: {receipt.groupLeaderId.name}</p>
                <p>Participants: {receipt.users.map(user => user.name).join(", ")}</p>
                {isGroupLeader && (
                    <div className="receipt-card-actions">
                    <button onClick={handleEdit}>Edit</button>
                    <button onClick={handleDelete} disabled={deleting}>
                        Delete
                    </button>
                </div>
                )}
                
             </div>
        </div>
    );
}