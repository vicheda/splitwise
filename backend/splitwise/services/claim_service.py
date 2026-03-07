from unittest import result
from uuid import UUID
from typing import List
from django.core.exceptions import ValidationError
from django.db import transaction
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

# New linking for organization
from ..models.user_model import User
from ..models.item_model import Item
from ..models.claims_model import Claims
from ..models.receipt_model import Receipt

class ClaimService:
    # update claim
    # input: claim_id, item_id, user_id
    # output: updated claim
    # TODO: needs to add amount? to model since 1 person can claim fractions of an item
    @staticmethod
    def update_claim(claim_id: UUID, item_id: UUID = None, user_id: UUID = None) -> Claims:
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
    @staticmethod
    def get_claim(claim_id: UUID) -> Claims:
        try:
            claim = Claims.objects.get(claim_id=claim_id)
            return claim
        except Claims.DoesNotExist:
            raise ValidationError(f"Claim {claim_id} not found")
    
    # get user claims for a receipt
    # input: receipt_id, user_id
    # output: list of claims (claim_id, item_id)
    @staticmethod
    def get_user_claims_for_receipt(receipt_id: UUID, user_id: UUID) -> List[Claims]:
        try:
            claims = Claims.objects.filter(item_id__receipt_id=receipt_id, user_id=user_id)
            return claims
        except Claims.DoesNotExist:
            raise ValidationError(f"No claims found for user {user_id} on receipt {receipt_id}")
    
    # delete a claim from the claims table
    # input: claim_id
    # output: boolean; true if operation successful, false if otherwise
    @staticmethod
    def delete_claim(claim_id: UUID) -> bool:
        item_id = None
        receipt_id = None
        user_id = None
        result = False

        with transaction.atomic():
            try:
                claims = Claims.objects.select_for_update().get(claim_id = claim_id)
                item = Item.objects.select_for_update().get(item_id=claims.item_id_id)
                item_id = str(item.item_id)
                user_id = str(claims.user_id_id)
                receipt_id = str(item.receipt_id_id)

                if item.num_claims > 0:
                    item.num_claims -= 1
                    item.save()
                
                deleted, _ = claims.delete()
                result = deleted > 0

            except Claims.DoesNotExist:
                raise ValidationError(f"No claim with claim ID {claim_id} exists.")
        
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            f"receipt_{receipt_id}",
            {
                "type": "broadcast_claim",
                "item_id": item_id,
                "user_id": user_id
            }
        )

        return result

            # deleted, _ = claims.delete()
            # return deleted > 0

    @staticmethod
    def create_claim(item_id: UUID, user_id: UUID) -> Claims:
        with transaction.atomic():
            try:
                # added select for update to lock the item row until the transaction is complete
                item = Item.objects.select_for_update().get(item_id=item_id)
                user = User.objects.get(user_id=user_id)

                # claim = Claims.objects.create(item_id=item, user_id=user)
                claim, created = Claims.objects.get_or_create(item_id=item, user_id=user)
                
                if not created:
                    return claim

                item.num_claims += 1
                item.save()

                # Auto-add user as a receipt participant if not already
                receipt = item.receipt_id
                if not receipt.users.filter(user_id=user_id).exists():
                    receipt.users.add(user)

            except Item.DoesNotExist:
                raise ValidationError(f"Item {item_id} not found")
            except User.DoesNotExist:
                raise ValidationError(f"User {user_id} not found")
            
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            f"receipt_{item.receipt_id_id}", # The room ID
            {
                "type": "broadcast_claim", # This calls the method in consumers.py
                "item_id": str(item_id),
                "user_id": str(user_id)
            }
        )
        
        return claim



    @staticmethod
    def calculate_user_subtotal(user_id: UUID) -> float:
        try:
            user = User.objects.get(user_id=user_id)
            claims = Claims.objects.filter(user_id=user)
            user_subtotal = 0.0

            for claim in claims:
                num_claims = claim.item_id.num_claims
                user_subtotal += claim.item_id.price / num_claims
                
            return user_subtotal
        
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")
        
    @staticmethod
    def calculate_user_tax(user_id: UUID, receipt_id: UUID) -> float:
        try:
            user = User.objects.get(user_id=user_id)
            receipt = Receipt.objects.get(receipt_id=receipt_id)

            # Get all items on this receipt to compute total
            all_items = Item.objects.filter(receipt_id=receipt_id)
            receipt_items_total = float(sum(item.price for item in all_items))

            if receipt_items_total == 0:
                return 0.0

            # Get this user's claims on this receipt
            claims = Claims.objects.filter(user_id=user, item_id__receipt_id=receipt_id)
            # User's share = sum of (item.price / num_claims) for each claimed item
            user_share = sum(float(claim.item_id.price) / claim.item_id.num_claims for claim in claims)

            # Proportional fraction of the fixed receipt tax
            fraction = user_share / receipt_items_total
            return fraction * float(receipt.tax)
        
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")
        
        except Receipt.DoesNotExist:
            raise ValidationError(f"Receipt {receipt_id} not found")
        
    @staticmethod
    def calculate_user_tip(user_id: UUID, receipt_id: UUID) -> float:
        try:
            user = User.objects.get(user_id=user_id)
            receipt = Receipt.objects.get(receipt_id=receipt_id)

            # Get all items on this receipt to compute total
            all_items = Item.objects.filter(receipt_id=receipt_id)
            receipt_items_total = float(sum(item.price for item in all_items))

            if receipt_items_total == 0:
                return 0.0

            # Get this user's claims on this receipt
            claims = Claims.objects.filter(user_id=user, item_id__receipt_id=receipt_id)
            # User's share = sum of (item.price / num_claims) for each claimed item
            user_share = sum(float(claim.item_id.price) / claim.item_id.num_claims for claim in claims)

            # Proportional fraction of the fixed receipt tip
            fraction = user_share / receipt_items_total
            return fraction * float(receipt.tip)
        
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")
        
        except Receipt.DoesNotExist:
            raise ValidationError(f"Receipt {receipt_id} not found")