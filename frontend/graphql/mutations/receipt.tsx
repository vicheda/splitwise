import { gql } from '@apollo/client';

export const CREATE_RECEIPT = gql`
    mutation CreateReceipt($groupLeaderId: UUID!, $name: String!, $items: [ItemInput!]!, $participants: [ParticipantInput!]!, $subtotal: Float!, $tax: Float!, $tip: Float!, $receiptImageUrl: String!) {
        createReceipt(groupLeaderId: $groupLeaderId, name: $name, items: $items, participants: $participants, subtotal: $subtotal, tax: $tax, tip: $tip, receiptImageUrl: $receiptImageUrl) {
            receiptId
            name
            items {
                itemId
                name
                price
            }
            subtotal
            tax
            tip
            receiptImageUrl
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