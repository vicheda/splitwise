from uuid import UUID
from typing import List
from django.core.exceptions import ValidationError
from django.db import transaction

# New linking for organization
from ..models.user_model import User
from ..models.item_model import Item
from ..models.claims_model import Claims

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
        try:
            claims = Claims.objects.get(claim_id = claim_id)
        except Claims.DoesNotExist:
            raise ValidationError(f"No claim with claim ID {claim_id} exists.")
        
        deleted, _ = claims.delete()
        return deleted > 0
    
    # create a claim with concurrency locking
    def create_claim(item_id: UUID, user_id: UUID) -> Claims:
        try:
            with transaction.atomic(): # 
                item = Item.objects.select_for_update().get(item_id=item_id) # locks the item row so no other user can touch it until the transaction is complete
                user = User.objects.get(user_id=user_id)

                # Check if the claim already exists
                existing_claim = Claims.objects.filter(item_id=item, user_id=user).first()
                if existing_claim:
                    raise ValidationError(f"Sorry! {item.name} was just claimed by someone else. Please try claiming another item.")

                claim = Claims.objects.create(item_id=item, user_id=user)
                return claim
            
        except Item.DoesNotExist:
            raise ValidationError(f"Item {item_id} not found")
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")