import { Receipt } from "@/types/Receipt";
import { useMutation } from "@apollo/client/react";
import { useRouter } from "next/navigation";
import { DELETE_RECEIPT } from "@/graphql/mutations/receipt";
import { GET_RECEIPTS_BY_USER } from "@/graphql/queries/receipt";

interface ReceiptCardProps {
  receipt: Receipt;
  onClick?: (receiptId: string) => void;
}

export function ReceiptCard({ receipt, onClick }: ReceiptCardProps) {
    const router = useRouter();
    const subtotal = Number(receipt.subtotal);
    const tax = Number(receipt.tax);
    const tip = Number(receipt.tip);

    const totalAmount = subtotal + tax + tip;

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
    };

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
                <div className="receipt-card-actions">
                    <button onClick={handleEdit}>Edit</button>
                    <button onClick={handleDelete} disabled={deleting}>
                        {deleting ? "Deleting..." : "Delete"}
                    </button>
                </div>
             </div>
        </div>
    );
}