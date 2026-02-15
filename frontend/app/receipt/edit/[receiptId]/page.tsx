import EditReceipt from "@/components/organisms/edit-receipt";
import { use } from "react";

export default function EditReceiptPage({
    params,
}: {
    params: Promise<{ receiptId: string }>;
}) {
    // retrieve receipt id from the path parameter
    const { receiptId } = use(params);

    return <EditReceipt receiptId={receiptId} />;
}
