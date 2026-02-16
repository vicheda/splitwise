# Design Doc
**Authors:** Raymond Gu, Darian Liang, Vicheda Narith, Maanvi Sarwadi, Isabella (Chisa) Yan <br>
**Class:** COMP_SCI 303 <br>
**Project:** Final Project <br>

## Architecture Overview

### | Problem Framing
For milestone 1, we decided to simplify the problem in order to focus on implementing basic features. The architecture we used is shown below: <br>

<img src="documentation_files/milestone_1/Diagram_1.png" width=700><br>

Here are some assumptions we made to simplify the problem:

- **Users claim entire items**: Allowing users to claim portions of items requires a lot of checks (like keeping track of portion claimed) and complicated scenarios (calculating tax/tip porportion with partial claims). To simplify this problem, we've decided to only allow users to claim entire objects for this milestone.

- **Receipt is not parsed**: We currently do not parse the receipt and expect the items to be directly given. Future iterations will included receipt parsing.

- **No authorization**: We currently do not include authorization to switch between users.

- **Group leader pays**: We expect the group leader to be the one that paid for the receipt.

### | Boundaries & Responsibilities
The responsibilities of each component of the app is shown below: <br>

<img src="documentation_files/milestone_1/Diagram_2.png" width=700><br>

### | Sequence Diagram
Here are the 2 sequence diagrams for our app: <br>

<img src="documentation_files/milestone_1/Diagram_3.png" width=700><br>

<img src="documentation_files/milestone_1/Diagram_4.png" width=700><br>

## Data Model (Schema)

### | User Type
The `User` Type represents a user of the app. A `User` can be either a Group Leader or a member of the group. This type has the following attributes:
- user_id
- name  

### | Receipt Type

The `Receipt` Type represents a receipt that has been uploaded and simulates a group. `Receipt` has a <u>Many-to-Many relationship</u> with `User` and a <u>One-to-Many Relationship</u> with `Item`. This type has the following attributes:
- receipt_id
- name
- subtotal
- tax
- tip
- receipt_image_url

### | Item Type
The `Item` Type represents an individual item in a receipt. Each item is linked to one receipt, but can be claimed by many users. The claim is represented in the `Claim` Type. This type has the following attributes:
- item_id
- receipt_id
- name
- price

### | Claims Type
The `Claim` Type represents a claim that a user has on an item. This relationship allows for multiple users to claim fractional shares of an item. `Claim` essentially links `User` and `Item` together. This type has the following attributes:
- claim_id
- item_id
- user_id

## API Design
**Endpoint**: `POST /graphql`

**Queries**
- `getReceipt(receiptId: UUID)` -> Retrieves all of the receipt details when given the receipt_id
- `getReceiptItems(receiptId: UUID)` -> Retrieves all items that are associated with the receipt_id when given the receipt_id as an input
- `getReceiptsByUser(userId: UUID)` -> Retrieves the groups/receipts that the user is in (either as a group member or leader)

**Mutations**
- `createReceipt(groupLeaderId: UUID, name: str, items: [ItemInput!], subtotal: float, tax: float, tip: float, receiptImageUrl: str)` -> creates a receipt when given the group_leader_id, name of the receipt, items in the receipt, tax, tip, and receiptImageUrl; subtotal is calculated from the list of Items given
- `updateReceipt (receiptId: UUID, name: str, users: [UUID!])` -> updates the name of the receipt or users that are part of the group
- `deleteReceipt(receiptId: $receiptId)` -> deletes receipt using receipt_id

**<Design Explanations:**
<ol>
    <li> Simple Actions - We use standard REST endpoints to access the create and edit pages.
    <li> Nested Data - GraphQL queries allow us to query nested data in one request rather than multiple requests, which reduces latency.
    <li> Realtime Updates - Our plan is to use WebSockets to simulate realtime updates that users are making on the app. An example would be multiple users can claim an item simultaneously, which means that users should be able to join a session and collaboratively make updates through an open socket.
</ol>

**Code for Queries**:
```
query {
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
    getReceiptItems(receiptId: $receiptId) {
      itemId
      name
      price
    }
    getReceiptsByUser(userId: $userId) {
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
```

**Code for Mutations**:
```
mutation {
    createReceipt(groupLeaderId: UUID, name: str, items: [ItemInput!], subtotal: float, tax: float, tip: float, receiptImageUrl: str) {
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
    updateReceipt (receiptId: UUID, name: str, users: [UUID!]) {
            receiptId
            name
            users {
                userId
                name
            }
        }
    deleteReceipt(receiptId: UUID)
}
```

## Failure Scenarios
1. Concurrent Receipt Updates (Race Condition)
- Description: Two users update the receipt at almost the same exact time (ex. both change the name of the receipt)
- Implication: The second write would overwrite the first one and different clients could potentially show different receipt names/users until they refresh. 
- Recovery:
  - Add an optimistic field on `Receipt` like a timestamp indicating when it was updated and require clients to send it with `update_receipt`
  - Re-fetch the latest receipt after any conflict and prompt the user to reapply their change on top of the newest state

2. Network Failure During Mutation (Network Failure)
- Description: The group leader submits a receipt or a claim mutation but their connection drops before they receive a response. 
- Implication: The client doesn't know if the mutation succeeded or the request never reached the server. If the user ends up retrying blindly, they could accidentally create duplicates or end up with UI state that doesn't match the DB.
- Recovery:
  - Treat the database as the single source of truth and re-fetch the items after any timeout
  - Send a unique request ID with create receipt requests, so if the same request is tried again, the existing receipt will be returned instead of creating a new one
  - Make sure claim mutations are validated server-side so retries can fail safely instead of corrupting the state

3. User disconnects in the middle of session (Session Abandonment)
- Description: A user disconnects in the middle of a session, maybe due to faulty network or their browser crashes, while claims are still being made. 
- Implication: The disconnected user's UI becomes stale and they may think that they claimed something that didn't persist. When other users finish claiming their items, when the user comes back their owed amount might be different from before they left. Also, if they claimed an item but don't come back, the group needs a way to remove their claims. 
- Recovery:
  - Persist all claims and group membership in Postgres so that the session state can survive disconnects
  - After reconnecting, the client re-fetches `Get_Receipt`, `Get_Items`, and the user's claims to resync from the database
  - Add a group leader override feature to remove a user's claims if they abandon the session before finishing, so the group doesn't get stuck with claims that won't be resolved

