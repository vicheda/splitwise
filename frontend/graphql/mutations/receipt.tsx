import { gql } from '@apollo/client';

export const UPDATE_RECEIPT = gql`
    mutation UpdateReceipt (
        $receiptId: UUID!
        $name: String
        $subtotal: Decimal
        $tax: Decimal
        $tip: Decimal
        $receiptImageUrl: String
    ) {
        updateReceipt (
            receiptId: $receiptId
            name: $name
            subtotal: $subtotal
            tax: $tax
            tip: $tip
            receiptImageUrl: $receiptImageUrl
        ) {
            receiptId
            name
            subtotal
            tax
            tip
            receiptImageUrl
        }
    }
`;