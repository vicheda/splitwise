import { gql } from '@apollo/client';

export const CREATE_RECEIPT = gql`
    mutation CreateReceipt($groupLeaderId: UUID!, $name: String!, $items: [ItemInput!]!, $subtotal: Float!, $tax: Float!, $tip: Float!, $receiptImageUrl: String!) {
        createReceipt(groupLeaderId: $groupLeaderId, name: $name, items: $items, subtotal: $subtotal, tax: $tax, tip: $tip, receiptImageUrl: $receiptImageUrl) {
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