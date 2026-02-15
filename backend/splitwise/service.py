# business logic layer
import uuid
import strawberry
from django.db import transaction
from django.core.exceptions import ValidationError
from django.db.models import Prefetch
from typing import List
from .models import User, Receipt, Item, Claims
from decimal import Decimal

@strawberry.type
class UserType:
    user_id: str
    name: str

@strawberry.type
class ReceiptType:
    receipt_id: str
    group_leader_id: UserType
    users: List[UserType]
    name: str
    subtotal: Decimal
    tax: Decimal
    tip: Decimal
    receipt_image_url: str

@strawberry.type
class ItemType:
    item_id: str
    receipt_id: str
    name: str
    price: Decimal

@strawberry.type
class ClaimType:
    claim_id: str
    item_id: str
    user_id: str

class ReceiptService:

    # create receipt
    # input:
    # output: 
    def create_receipt(group_leader_id: str, name: str, items: List[tuple[str, Decimal, int]], tax: Decimal, tip: Decimal, receipt_image_url: str) -> Receipt:

        # Check validity of inputs
        if not items:
            raise ValidationError("Receipt must contain at least one item.")
        if tax < 0 or tip < 0:
            raise ValidationError("Tax and tip cannot be negative.")
        if not User.objects.filter(id=group_leader_id).exists():
            raise ValidationError("Group leader does not exist.")
        
        # Make sure rollbacks are applied if creation errors
        with transaction.atomic():

            # Create the receipt object (calculate subtotal after parsing items)
            receipt = Receipt.objects.create(group_leader_id = group_leader_id,
                                             subtotal = 0,
                                             tax = tax,
                                             tip = tip,
                                             receipt_image_url = receipt_image_url)
            receipt_id = receipt.receipt_id
            
            # Create items and calculate subtotal
            subtotal_tracker = 0
            for name, price, quantity in items:

                if price < 0:
                    raise ValidationError(f"Item '{name}' has negative price.")
                if quantity <= 0:
                    raise ValidationError(f"Item '{name}' must have quantity > 0.")
                
                # Create each item and track the subtotal
                for i in range(quantity):
                    ItemService.create_item(receipt_id, name, price)
                    subtotal_tracker += price

            # Update the subtotal of the receipt
            receipt.subtotal = subtotal_tracker
            receipt.save()

            return receipt

    # update receipt info
    # input: receipt_id, name, subtotal, tax, tip, receipt_image_url
    # output: updated receipt
    
    # note: only update the fields that are not None
    # i.e. update_receipt(receipt_id, name="New Name") will only update the name of the receipt, and keep the other fields unchanged
    def update_receipt(receipt_id: str, name: str = None, subtotal: Decimal = None, tax: Decimal = None, tip: Decimal = None, receipt_image_url: str = None) -> Receipt:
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
            
            receipt.save()
            return receipt
        
        except Receipt.DoesNotExist:
            raise ValidationError(f"Receipt {receipt_id} not found")

    # update receipt image
    # input: receipt_id, receipt_image_url
    # output: updated receipt
    def update_receipt_image(receipt_id: str, receipt_image_url: str) -> Receipt:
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
    
    # deletes a user from a receipt
    # input: user_id, receipt_id
    # output: boolean; true if operation successful, false if otherwise 
    def delete_user_from_receipt(user_id: str, receipt_id: str) -> bool:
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
    def delete_receipt(receipt_id: str) -> bool:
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
    def add_person_to_receipt(receipt_id: str, user_id: str) -> bool:
        try:
            receipt = Receipt.objects.get(receipt_id=receipt_id)
            user = User.objects.get(user_id=user_id)
            receipt.users.add(user)
            return True
        except Receipt.DoesNotExist:
            return False
        except User.DoesNotExist:
            return False

class ItemService:

    # update item
    # input: item_id, name, price
    # output: updated item
    def update_item(item_id: str, name: str = None, price: Decimal = None) -> Item:
        try:
            item = Item.objects.get(item_id=item_id)
            if name is not None:
                item.name = name
            if price is not None:
                item.price = price
            
            item.save()
            return item
        except Item.DoesNotExist:
            raise ValidationError(f"Item {item_id} not found")
    
    # get item
    # input: item_id
    # output: item info (receipt_id, name, price)
    def get_item(item_id: str) -> Item:
        try:
            item = Item.objects.get(item_id=item_id)
            return item
        except Item.DoesNotExist:
            raise ValidationError(f"Item {item_id} not found")
        
    # create item
    # input: receipt_id, name, price
    # output: boolean indicating success or failure
    def create_item(receipt_id: str, name: str, price: Decimal) -> bool:
        try:
            Item.objects.create(receipt_id=Receipt.objects.get(receipt_id=receipt_id), name=name, price=price)
            return True
        except Exception:
            return False
    
class UserService:
    # update user
    # input: user_id, name
    # output: updated user
    def update_user(user_id: str, name: str) -> User:
        try:
            user = User.objects.get(user_id=user_id)
            user.name = name
            user.save()
            return user
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")
    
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
        
    # create user
    # input: name
    # output: created user's id
    def create_user(name: str) -> str:
        try:
            user = User.objects.create(name=name)
            return str(user.user_id)
        except Exception:
            raise ValidationError(f"Error creating user {name}")

class ClaimService:
    # update claim
    # input: claim_id, item_id, user_id
    # output: updated claim
    # TODO: needs to add amount? to model since 1 person can claim fractions of an item
    def update_claim(claim_id: str, item_id: str = None, user_id: str = None) -> Claims:
        try:            
            claim = Claims.objects.get(claim_id=claim_id)
            if item_id is not None:
                claim.item_id = Item.objects.get(item_id=item_id)
            if user_id is not None:
                claim.user_id = User.objects.get(user_id=user_id)
            
            claim.save()
            return claim
        except Claims.DoesNotExist:
            raise ValidationError(f"Claim {claim_id} not found")
        except Item.DoesNotExist:
            raise ValidationError(f"Item {item_id} not found")
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")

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
    
    # delete a claim from the claims table
    # input: claim_id
    # output: boolean; true if operation successful, false if otherwise 
    def delete_claim(claim_id: str) -> bool:
        try:
            claims = Claims.objects.get(claim_id = claim_id)
        except Claims.DoesNotExist:
            raise ValidationError(f"No claim with claim ID {claim_id} exists.")
        
        deleted, _ = claims.delete()
        return deleted > 0