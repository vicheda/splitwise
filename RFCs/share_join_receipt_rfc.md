# Share & Join Receipt RFC

### Objective: 
Implement sharing a receipt via QR code/link and joining a receipt lobby via the QR code/link to other members.
- Share: the group leader can share a receipt by navigating to the receipt details page, where a QR code and join link are automatically be generated and display. The leader can copy the link or share the QR code with members.
- Join: a member can join a receipt lobby by scanning the QR code or pasting the join link sent by the leader. When they click join, they will be redirected to the receipt homepage. The member must already be logged in to join a receipt.

### Implementation:
- The server includes a joinUrl field on the receipt object that's returned when we query to get the receipt.
- As a leader, on the receipt detail page (receipt/{receiptId}), the frontend use the qrcode.react library and generates a QR code client-side from the joinUrl, and they can share it to members to join and claim their items.
- As a member, they paste the receipt url they got from the leader to /receipt/join page (where it says join lobby on the sidebar), extracts the receiptId, and redirect the user to /receipt/join/{receiptId}
- Join receipt page: POST /graphql/joinReceipt mutation. On success, the user is redirected to the home page. If the mutation failed, an error message will be displayed to the user.
- That joinReceipt mutation on the backend fetches the receipt and user records, then adds then adds the user to the receipt's participants many-to-many relationship. It returns true on success or raise an error on failure.

### Out of scope:
- Scanning the receipt to join with a device camera is currently out of scope. The user can only join via entering a link.
- There's no time-limit on the join links. They don't expire and are valid indefinitely.
- There's also no access control on sharing link, as any member who has the link can join.

### Sequence Diagram:
![alt text](./images/share_receipt.png)
![alt text](./images/join_receipt.png)
