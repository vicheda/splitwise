# business logic layer
import uuid
from django.db import transaction
from django.core.exceptions import ValidationError
from django.db.models import Prefetch
from typing import List
from .models import User, Receipt, Item, Claims

class ReceiptService:
    # get receipt
    # input: receipt_id
    # output: receipt info (group_leader_id, users (members), name (of receipt), subtotal, tax, tip, receipt_image_url)
    def get_receipt(receipt_id: str) -> Receipt:
        try:
            receipt = Receipt.objects.get(receipt_id=receipt_id)
            return receipt
        except Receipt.DoesNotExist:
            raise ValidationError(f"Receipt {receipt_id} not found")

    # get receipt items
    # input: receipt_id
    # output: list of items (item_id, name, price)
    # note: use prefetch_related to 1 query: get the receipt, 1 query: get items, so it's receipt.items
    def get_receipt_items(receipt_id: str) -> List[Item]:
        try:
            receipt = Receipt.objects.prefetch_related('items').get(receipt_id=receipt_id)
            items = receipt.items.all()
            return items
        except Receipt.DoesNotExist:
            raise ValidationError(f"Receipt {receipt_id} not found")

    # get group leader and group members of a receipt
    # input: receipt_id
    # output: group leader (user_id, name), list of group members (user_id, name)
    def get_group_leader_and_members(receipt_id: str):
        try:
            receipt = Receipt.objects.get(receipt_id=receipt_id)
            group_leader = receipt.group_leader_id
            group_members = receipt.users.all()
            return group_leader, group_members
        except Receipt.DoesNotExist:
            raise ValidationError(f"Receipt {receipt_id} not found")

class ItemService:
    # get item
    # input: item_id
    # output: item info (receipt_id, name, price)
    def get_item(item_id: str) -> Item:
        try:
            item = Item.objects.get(item_id=item_id)
            return item
        except Item.DoesNotExist:
            raise ValidationError(f"Item {item_id} not found")
    
class UserService:
    # get user
    # input: user_id
    # output: user info (name)
    def get_user(user_id: str) -> User:
        try:
            user = User.objects.get(user_id=user_id)
            return user
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")

    # get all receipts of a user
    # input: user_id
    # output: list of receipts (receipt_id, group_leader_id, name, subtotal, tax, tip, receipt_image_url)
    def get_receipts_by_user(user_id: str) -> List[Receipt]:
        try:
            user = User.objects.get(user_id=user_id)
            receipts = Receipt.objects.filter(group_leader_id=user)
            return receipts
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")

class ClaimService:
    # get claim
    # input: claim_id
    # output: claim info (item_id, user_id)
    def get_claim(claim_id: str) -> Claims:
        try:
            claim = Claims.objects.get(claim_id=claim_id)
            return claim
        except Claims.DoesNotExist:
            raise ValidationError(f"Claim {claim_id} not found")
    
    # get user claims for a receipt
    # input: receipt_id, user_id
    # output: list of claims (claim_id, item_id)
    def get_user_claims_for_receipt(receipt_id: str, user_id: str) -> List[Claims]:
        try:
            claims = Claims.objects.filter(item_id__receipt_id=receipt_id, user_id=user_id)
            return claims
        except Claims.DoesNotExist:
            raise ValidationError(f"No claims found for user {user_id} on receipt {receipt_id}")