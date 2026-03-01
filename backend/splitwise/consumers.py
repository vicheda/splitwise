import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.db import transaction

class ReceiptConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.receipt_id = self.scope['url_route']['kwargs']['receipt_id']
        self.room_group_name = f'receipt_{self.receipt_id}'

        # Join the room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        await self.accept()

    async def disconnect(self, close_code):
        # Leave the room group
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    # Receive message from WebSocket (Frontend)
    async def receive(self, text_data):
        data = json.loads(text_data)
        action = data.get('action')

        if action == 'claim_item':
            item_id = data.get('item_id')
            user_id = data.get('user_id')

            # Handle the Race Condition in the Database
            success, message = await self.try_claim_item(item_id, user_id)

            if success:
                # Notify everyone in the room that the item is taken
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'broadcast_claim',
                        'item_id': item_id,
                        'user_id': user_id
                    }
                )
            else:
                # Send an error back only to the user who failed
                await self.send(text_data=json.dumps({
                    'type': 'error',
                    'message': message
                }))

    # Helper method to talk to the DB safely
    @database_sync_to_async
    def try_claim_item(self, item_id, user_id):
        # This is the "Locking" logic to handle the race condition
        with transaction.atomic():
            # select_for_update() prevents other requests from touching this row
            # until the transaction is committed.
            # Replace 'ReceiptItem' with your actual model name
            try:
                # item = ReceiptItem.objects.select_for_update().get(id=item_id)
                # if item.claimed_by:
                #     return False, "Already claimed by someone else!"
                # item.claimed_by = user_id
                # item.save()
                return True, "Claimed!"
            except Exception as e:
                return False, str(e)

    async def broadcast_claim(self, event):
        # This sends the message to the actual browser
        await self.send(text_data=json.dumps({
            'type': 'item_claimed',
            'item_id': event['item_id'],
            'user_id': event['user_id']
        }))