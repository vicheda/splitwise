import { gql } from '@apollo/client';

export const CREATE_RECEIPT = gql`
    mutation CreateReceipt($groupLeaderId: UUID!, $name: String!, $items: [ItemInput!]!, $subtotal: Float!, $tax: Float!, $tip: Float!, $receiptImageUrl: String!, $receiptDate: DateTime) {
        createReceipt(groupLeaderId: $groupLeaderId, name: $name, items: $items, subtotal: $subtotal, tax: $tax, tip: $tip, receiptImageUrl: $receiptImageUrl, receiptDate: $receiptDate) {
            receiptId
            name
            receiptDate
            items {
                itemId
                name
                price
            }
            subtotal
            tax
            tip
            receiptImageUrl
            joinUrl
            groupLeaderId {
                userId
                name
            }
            users {
                userId
                name
            }
        }
    }
`;

export const UPDATE_RECEIPT = gql`
    mutation UpdateReceipt (
        $receiptId: UUID!
        $name: String
        $users: [UUID!]
        $receiptDate: DateTime
    ) {
        updateReceipt (
            receiptId: $receiptId
            name: $name
            users: $users
            receiptDate: $receiptDate
        ) {
            receiptId
            name
            receiptDate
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

export const ADD_USER_TO_RECEIPT = gql`
    mutation JoinReceipt($receiptId: UUID!, $userId: UUID!) {
        joinReceipt(receiptId: $receiptId, userId: $userId)
    }
`;

export const CREATE_CLAIM = gql`
    mutation CreateClaim($itemId: UUID!, $userId: UUID!) {
        createClaim(itemId: $itemId, userId: $userId) {
            claimId
            itemId
            userId
        }
    }
`;

export const DELETE_CLAIM = gql`
    mutation DeleteClaim($claimId: UUID!) {
        deleteClaim(claimId: $claimId)
    }
`;