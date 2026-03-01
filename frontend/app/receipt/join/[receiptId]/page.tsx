
import { use } from "react";
export default function JoinPage({
    params,
}: {
    params: Promise<{ receiptId: string }>;
}) {
    // retrieve receipt id from the path parameter
    const { receiptId } = use(params);

    return (
        <div>You have found the receipt page!</div>
    );
}
