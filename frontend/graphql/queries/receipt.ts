import { gql } from '@apollo/client';

export const GET_RECEIPT = gql`
  query GetReceipt($receiptId: UUID!) {
    getReceipt(receiptId: $receiptId) {
      receiptId
      name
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

export const GET_RECEIPT_ITEMS = gql`
  query GetReceiptItems($receiptId: UUID!) {
    getItem(receiptId: $receiptId) {
      itemId
      name
      price
    }
  }
`;
