import { gql } from '@apollo/client';

export const UPDATE_RECEIPT = gql`
    mutation UpdateReceipt (
        $receiptId: UUID!
        $name: String
        $users: [UUID!]
    ) {
        updateReceipt (
            receiptId: $receiptId
            name: $name
            users: $users
        ) {
            receiptId
            name
            users {
                userId
                name
            }
        }
    }
`;

export const DELETE_RECEIPT = gql`
    mutation DeleteReceipt($receiptId: UUID!) {
        deleteReceipt(receiptId: $receiptId)
    }
`;