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
      joinUrl
      receiptDate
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
    getReceiptItems(receiptId: $receiptId) {
      itemId
      name
      price
      numClaims
    }
  }
`;

export const GET_RECEIPTS_BY_USER = gql`
  query GetReceiptsByUser($userId: UUID!) {
    getReceiptsByUser(userId: $userId) {
      receiptId
      name
      subtotal
      tax
      tip
      receiptImageUrl
      joinUrl
      receiptDate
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

export const GET_RECEIPTS_BY_GROUP_LEADER = gql`
  query GetReceiptsByGroupLeader($groupLeaderId: UUID!) {
    getReceiptsByGroupLeader(groupLeaderId: $groupLeaderId) {
      receiptId
      name
      subtotal
      tax
      tip
      receiptImageUrl
      joinUrl
      receiptDate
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

export const GET_USER_CLAIMS_FOR_RECEIPT = gql`
    query GetUserClaimsForReceipt($receiptId: UUID!, $userId: UUID!) {
        getUserClaimsForReceipt(receiptId: $receiptId, userId: $userId) {
            claimId
            itemId
        }
    }
`;

export const SEARCH_RECEIPTS = gql`
  query SearchReceipts($userId: UUID!, $query: String!) {
    searchReceipts(userId: $userId, query: $query) {
      receiptId
      name
      subtotal
      tax
      tip
      receiptImageUrl
      joinUrl
      receiptDate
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