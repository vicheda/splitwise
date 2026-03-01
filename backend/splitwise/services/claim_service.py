from uuid import UUID
from typing import List
from django.core.exceptions import ValidationError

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
        try:
            claims = Claims.objects.get(claim_id = claim_id)
            item = claims.item_id
            item.num_claims -= 1
            item.save()
        except Claims.DoesNotExist:
            raise ValidationError(f"No claim with claim ID {claim_id} exists.")
        
        deleted, _ = claims.delete()
        return deleted > 0

    @staticmethod
    def create_claim(item_id: UUID, user_id: UUID) -> Claims:
        try:
            item = Item.objects.get(item_id=item_id)
            user = User.objects.get(user_id=user_id)
            claim = Claims.objects.create(item_id=item, user_id=user)

            item.num_claims += 1
            item.save()

            return claim
        except Item.DoesNotExist:
            raise ValidationError(f"Item {item_id} not found")
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")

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
            claims = Claims.objects.filter(user_id=user, item_id__receipt_id=receipt_id)
            receipt = Receipt.objects.get(receipt_id=receipt_id)

            receipt_total = sum(claim.item_id.price for claim in claims)
            receipt_tax = receipt.tax

            user_total = ClaimService.calculate_user_subtotal(user_id)

            fraction = user_total / receipt_total if receipt_total > 0 else 0
            tax = fraction * receipt_tax

            return tax
        
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")
        
        except Receipt.DoesNotExist:
            raise ValidationError(f"Receipt {receipt_id} not found")
        
    @staticmethod
    def calculate_user_tax(user_id: UUID, receipt_id: UUID) -> float:
        try:
            user = User.objects.get(user_id=user_id)
            claims = Claims.objects.filter(user_id=user, item_id__receipt_id=receipt_id)
            receipt = Receipt.objects.get(receipt_id=receipt_id)

            receipt_total = sum(claim.item_id.price for claim in claims)
            receipt_tax = receipt.tax

            user_total = ClaimService.calculate_user_subtotal(user_id)

            fraction = user_total / receipt_total if receipt_total > 0 else 0
            tax = fraction * receipt_tax

            return tax
        
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")
        
        except Receipt.DoesNotExist:
            raise ValidationError(f"Receipt {receipt_id} not found")