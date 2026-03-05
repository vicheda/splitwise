# Websocket - Concurrent Session RFC

### Objective:
Implement a way for multiple users to simultaneously view the same receipt and claim items through a concurrent session without data conflicts
- If User A attempts to claim an item and User B tries to claim the item while User A’s transaction is being processed, then User B’s transaction should not go through. The system must handle the race condition correctly.
- While User A’s transaction is being processed, the UI should show both 1) the loading/claiming text and 2) the locked text on User B’s screen indicating that they cannot claim the item
- Once User A’s transaction is complete, User B should be able to claim the same item, which then updates the subtotal. The UI must recalculate subtotal, tax, and tip based on the updated state.

### Implementation:
We decided to use Django Channels to retrofit the application’s ability to support both HTTP requests and Websocket connections.
- **Daphne (ASGI)**: Allows for both HTTP requests and Websocket connections to go through. This is configured in our settings.py and asgi.py. The application is served through ProtocolTypeRouter, which routes concurrent Websocket traffic to all users on the channel.
- **Consumer**: Users connecting to /ws/receipt/<receiptId>/ are added to a Channel Group named receipt_<receiptId>. The consumer listens for broadcast events from the backend services and pushes JSON payloads to connected clients.
- **Broadcast Messages**: After the database transaction successfully commits, the service will trigger channel_layer.group_send() to broadcast an item_claimed event to the receipt's specific room.
- **Atomic Transactions**: By using transaction.atomic() with select_for_update() in claim, we are able to ensure that only one transaction is completed at a time.

### Out of scope:
- **Offline synchronization**: Currently the application supports both users using the application while online and will update states accurately. However, the application does not handle users going offline.
- **Advance Reservation/Time-Based Locking**: Generally for these applications, the user has a claim on an item and needs to confirm it within a specified period of time before they lose the claim. Our application does not implement this and simply goes through with the claim request once the checkmark is clicked.
