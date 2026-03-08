from datetime import datetime
from uuid import UUID
from django.db import transaction
from django.core.exceptions import ValidationError
from typing import List, Optional
from decimal import Decimal
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from django.conf import settings

# New Linking for organization
from ..graphql.types.user_type import UserType
from ..graphql.types.receipt_type import ReceiptType
from ..graphql.types.item_type import ItemType
from ..graphql.types.claim_type import ClaimType

from ..graphql.inputs.item_input import ItemInput

from ..models.user_model import User
from ..models.receipt_model import Receipt
from ..models.item_model import Item
from ..models.claims_model import Claims

from .item_service import ItemService

from .agent_logic.agent import find_relevant_receipts

class ReceiptService:

    # create receipt
    # input:
    # output: 
    @staticmethod
    def create_receipt(group_leader_id: UUID, name: str, items: List[ItemInput], subtotal: Decimal, tax: Decimal, tip: Decimal, receipt_image_url: str) -> Receipt:
        try: 
            # Check validity of inputs
            if tax < 0 or tip < 0:
                raise ValidationError("Tax and tip cannot be negative.")
            if not User.objects.filter(user_id=group_leader_id).exists():
                raise ValidationError("Group leader does not exist.")
            
            # Make sure rollbacks are applied if creation errors
            with transaction.atomic():

                # Get the group leader
                group_leader = User.objects.get(user_id = group_leader_id)

                # Create the receipt object (calculate subtotal after parsing items)
                receipt = Receipt.objects.create(group_leader_id = group_leader,
                                                name = name,
                                                subtotal = subtotal,
                                                tax = tax,
                                                tip = tip,
                                                receipt_image_url = receipt_image_url)
                receipt_id = receipt.receipt_id

                # Create items and calculate subtotal
                for item_data in items:

                    name = item_data.name
                    price = item_data.price
                    # quantity = item_data.quantity

                    if price < 0:
                        raise ValidationError(f"Item '{name}' has negative price.")
                    # if quantity <= 0:
                    #     raise ValidationError(f"Item '{name}' must have quantity > 0.")
                    
                    # Create each item and track the subtotal
                    # for i in range(quantity):
                    #     ItemService.create_item(receipt_id, name, price)
                    #     subtotal_tracker += price
                    ItemService.create_item(receipt_id, name, price)
                    
                # url receipt to join
                receipt.join_url = f"{settings.FRONTEND_URL}/receipt/join/{receipt_id}"

                receipt.save()

                # Add the group leader as a participant on the receipt
                receipt.users.add(group_leader)

                return receipt
        except Exception as e:
            print("REAL ERROR:", repr(e))
            raise

    # update receipt info
    # input: receipt_id, name, subtotal, tax, tip, receipt_image_url
    # output: updated receipt
    
    # note: only update the fields that are not None
    # i.e. update_receipt(receipt_id, name="New Name") will only update the name of the receipt, and keep the other fields unchanged
    @staticmethod
    def update_receipt(receipt_id: UUID, name: str = None, users: List[UUID] = None, subtotal: Decimal = None, tax: Decimal = None, tip: Decimal = None, receipt_image_url: str = None) -> Receipt:
        try:
            receipt = Receipt.objects.get(receipt_id=receipt_id)
            if name is not None:
                receipt.name = name
            if subtotal is not None:
                receipt.subtotal = subtotal
            if tax is not None:
                receipt.tax = tax
            if tip is not None:
                receipt.tip = tip
            if receipt_image_url is not None:
                receipt.receipt_image_url = receipt_image_url
            if users is not None:
                user_objects = User.objects.filter(user_id__in=users)
                receipt.users.set(user_objects)
            
            receipt.save()
            return receipt
        
        except Receipt.DoesNotExist:
            raise ValidationError(f"Receipt {receipt_id} not found")

    # update receipt image
    # input: receipt_id, receipt_image_url
    # output: updated receipt
    @staticmethod
    def update_receipt_image(receipt_id: UUID, receipt_image_url: str) -> Receipt:
        try:
            receipt = Receipt.objects.get(receipt_id=receipt_id)
            receipt.receipt_image_url = receipt_image_url
            receipt.save()
            return receipt
        
        except Receipt.DoesNotExist:
            raise ValidationError(f"Receipt {receipt_id} not found")
    
    # get receipt
    # input: receipt_id
    # output: receipt info (group_leader_id, users (members), name (of receipt), subtotal, tax, tip, receipt_image_url)
    @staticmethod
    def get_receipt(receipt_id: UUID) -> Receipt:
        try:
            receipt = Receipt.objects.get(receipt_id=receipt_id)
            return receipt
        except Receipt.DoesNotExist:
            raise ValidationError(f"Receipt {receipt_id} not found")

    # get receipt items
    # input: receipt_id
    # output: list of items (item_id, name, price)
    # note: use prefetch_related to 1 query: get the receipt, 1 query: get items, so it's receipt.items
    @staticmethod
    def get_receipt_items(receipt_id: UUID) -> List[Item]:
        try:
            receipt = Receipt.objects.prefetch_related('items').get(receipt_id=receipt_id)
            items = receipt.items.all()
            return items
        except Receipt.DoesNotExist:
            raise ValidationError(f"Receipt {receipt_id} not found")

    # get group leader and group members of a receipt
    # input: receipt_id
    # output: group leader (user_id, name), list of group members (user_id, name)
    @staticmethod
    def get_group_leader_and_members(receipt_id: UUID):
        try:
            receipt = Receipt.objects.get(receipt_id=receipt_id)
            group_leader = receipt.group_leader_id
            group_members = receipt.users.all()
            return group_leader, group_members
        except Receipt.DoesNotExist:
            raise ValidationError(f"Receipt {receipt_id} not found")
    
    # deletes a user from a receipt
    # input: user_id, receipt_id
    # output: boolean; true if operation successful, false if otherwise 
    @staticmethod
    def delete_user_from_receipt(user_id: UUID, receipt_id: UUID) -> bool:
        try:
            receipt = Receipt.objects.get(receipt_id=receipt_id)
            user = receipt.users.get(user_id = user_id)
        except Receipt.DoesNotExist: 
            raise ValidationError(f"Receipt {receipt_id} not found")
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not attached to receipt {receipt_id}")
        
        receipt.users.remove(user)
        return True       
       
    # deletes a receipt from the database
    # input: receipt_id
    # output: boolean; true if operation successful, false if otherwise 
    @staticmethod
    def delete_receipt(receipt_id: UUID) -> bool:
        try:
            receipt = Receipt.objects.get(receipt_id=receipt_id)
        except Receipt.DoesNotExist: 
            raise ValidationError(f"Receipt {receipt_id} not found")
        
        # if the receipt is found, then delete
        deleted, _ = receipt.delete()
        return deleted > 0 # true if successful, false otherwise 
        
    # add person to receipt
    # input: receipt_id, user_id
    # output: boolean indicating success or failure
    @staticmethod
    def add_user_to_receipt(receipt_id: UUID, user_id: UUID) -> bool:
        try:
            receipt = Receipt.objects.get(receipt_id=receipt_id)
            user = User.objects.get(user_id=user_id)
            
            # check if user is the group leader
            if receipt.group_leader_id.user_id == user_id:
                raise ValidationError("Group leader cannot join their own receipt.")
            
            # check if user is already in the receipt
            if receipt.users.filter(user_id=user_id).exists():
                raise ValidationError("User is already a member of this receipt.")
            
            receipt.users.add(user)
            
            # Broadcast to WebSocket that a new member joined the receipt
            # This notifies users viewing the receipt details page
            channel_layer = get_channel_layer()
            async_to_sync(channel_layer.group_send)(
                f'receipt_{receipt_id}',
                {
                    'type': 'receipt_member_joined',
                    'user_id': str(user_id),
                    'user_name': user.name
                }
            )
            
            return True
        except Receipt.DoesNotExist:
            raise ValidationError(f"Receipt {receipt_id} not found")
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")

    @staticmethod
    def search_receipts(user_id: UUID, query: str) -> list[ReceiptType]:
        relevant_ids = find_relevant_receipts(query, user_id, threshold=60)
        return [ReceiptService.get_receipt(receipt_id) for receipt_id in relevant_ids]