import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.db import transaction
from .models import Item, Claims, User


class ReceiptConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.receipt_id = self.scope['url_route']['kwargs']['receipt_id']
        self.room_group_name = f'receipt_{self.receipt_id}'
        self.user_id = None
        self.username = None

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

        if self.user_id:
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'user_left',
                    'user_id': self.user_id
                }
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
        elif action in ['join', 'ping_presence']:
            self.user_id = data.get('user_id')
            self.user_name = data.get('user_name')
            
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'user_joined',
                    'user_id': self.user_id,
                    'user_name': self.user_name
                }
            )

    async def user_left(self, event):
        await self.send(text_data=json.dumps({
            'type': 'user_left',
            'user_id': event['user_id']
        }))
        
    async def user_joined(self, event):
        await self.send(text_data=json.dumps({
            'type': 'user_joined',
            'user_id': event['user_id'],
            'user_name': event['user_name']
        }))

    async def receipt_member_joined(self, event):
        await self.send(text_data=json.dumps({
            'type': 'receipt_member_joined',
            'user_id': event['user_id'],
            'user_name': event['user_name']
        }))

    # Helper method to talk to the DB safely
    @database_sync_to_async
    def try_claim_item(self, item_uuid, user_uuid):        
        with transaction.atomic():
            # 1. Lock the item row to update the count safely
            item = Item.objects.select_for_update().get(item_id=item_uuid)
            user = User.objects.get(user_id=user_uuid)

            # 2. Check if this specific user already claimed this item
            # get_or_create is naturally atomic within a transaction
            claim, created = Claims.objects.get_or_create(
                item_id=item,
                user_id=user
            )

            if not created:
                return False, "You have already claimed this item!"

            # 3. Increment the counter safely
            item.num_claims += 1
            item.save()
            
            return True, {
                "item_id": str(item_uuid),
                "new_count": item.num_claims,
                "username": user.username # So we can show who claimed it
            }
        
    async def broadcast_claim(self, event):
        # This sends the message to the actual browser
        await self.send(text_data=json.dumps({
            'type': 'item_claimed',
            'item_id': event['item_id'],
            'user_id': event['user_id']
        }))