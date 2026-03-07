import strawberry
from typing import List, Optional
from uuid import UUID
#from .models import Receipt, Item, Claims
#from .service import ReceiptService, ItemService, ClaimService, ReceiptType, ItemType, ClaimType, ItemInput
from decimal import Decimal
from datetime import datetime

# linking from the actual folders for organization

from .graphql.types.user_type import UserType
from .graphql.types.receipt_type import ReceiptType
from .graphql.types.item_type import ItemType
from .graphql.types.claim_type import ClaimType

from .graphql.inputs.item_input import ItemInput

from .models.user_model import User
from .models.receipt_model import Receipt
from .models.item_model import Item
from .models.claims_model import Claims

from .services.user_service import UserService
from .services.receipt_service import ReceiptService
from .services.claim_service import ClaimService
from .services.item_service import ItemService

@strawberry.type
class Query:
    # Read functions - receipt, items, user
    @strawberry.field
    def get_receipt(self, receipt_id: UUID) -> ReceiptType:
        return ReceiptService.get_receipt(receipt_id)
    
    @strawberry.field
    def get_receipts_by_user(self, user_id: UUID) -> list[ReceiptType]:
        return UserService.get_receipts_by_user(user_id)

    @strawberry.field
    def get_receipts_by_group_leader(self, group_leader: UUID) -> list[ReceiptType]:
        return UserService.get_receipts_by_group_leader(group_leader)
    
    @strawberry.field
    def get_receipt_items(self, receipt_id: UUID) -> list[ItemType]:
        return ReceiptService.get_receipt_items(receipt_id)

    @strawberry.field
    def get_item(self, receipt_id: UUID) -> list[ItemType]:
        return ItemService.get_items(receipt_id)
    
    @strawberry.field
    def get_user(self, user_id: UUID) -> UserType:
        return UserService.get_user(user_id)

    @strawberry.field
    def get_user_by_username(self, username: str) -> UserType:
        return UserService.get_user_by_username(username)
    
    @strawberry.field
    def get_user_claims_for_receipt(self, receipt_id: UUID, user_id: UUID) -> list[ClaimType]:
        return ClaimService.get_user_claims_for_receipt(receipt_id, user_id)
    
    @strawberry.field
    def search_receipts(self, user_id: UUID, query: str) -> list[ReceiptType]:
        return ReceiptService.search_receipts(user_id, query)

@strawberry.type
class Mutation:
    
    # Create functions - person, receipt, item, claim
    @strawberry.field
    def create_user(self, name: str, username: str) -> UserType:
        return UserService.create_user(name, username)
    
    @strawberry.field
    def create_receipt(self, group_leader_id: UUID, name: str, items: List[ItemInput], subtotal: float, tax: float, tip: float, receipt_image_url: str) -> ReceiptType:
        return ReceiptService.create_receipt(group_leader_id, name, items, subtotal, tax, tip, receipt_image_url)
    
    @strawberry.field
    def create_claim(self, item_id: UUID, user_id: UUID) -> ClaimType:
        return ClaimService.create_claim(item_id, user_id)
    
    # Update functions - person, receipt, item, claim?
    @strawberry.field
    def update_user(self, user_id: UUID, name: str) -> UserType:
        return UserService.update_user(user_id, name)
    
    @strawberry.field
    def update_receipt(
        self,
        receipt_id: UUID,
        name: str | None = None,
        users: list[UUID] | None = None, 
        subtotal: Decimal | None = None,
        tax: Decimal | None = None,
        tip: Decimal | None = None,
        receipt_image_url: str | None = None,
    ) -> ReceiptType:
        return ReceiptService.update_receipt(
            receipt_id=receipt_id,
            name=name,
            users=users,
            subtotal=subtotal,
            tax=tax,
            tip=tip,
            receipt_image_url=receipt_image_url,
        )
    
    @strawberry.field
    def update_claim(self, claim_id: UUID, item_id: UUID, user_id: UUID) -> ClaimType:
        return ClaimService.update_claim(claim_id, item_id, user_id)

    # Delete functions - person, receipt, item, claim
    @strawberry.field
    def delete_user_from_receipt(self, receipt_id: UUID, user_id: UUID) -> bool:
        return ClaimService.delete_user_from_receipt(receipt_id, user_id)
    
    @strawberry.field
    def delete_receipt(self, receipt_id: UUID) -> bool:
        return ReceiptService.delete_receipt(receipt_id) 

    @strawberry.field
    def delete_claim(self, claim_id: UUID) -> bool:
        return ClaimService.delete_claim(claim_id)   
    
    # Item mutations
    @strawberry.field
    def create_item(self, receipt_id: UUID, name: str, price: float) -> ItemType:
        return ItemService.create_item(receipt_id, name, price)
    
    @strawberry.field
    def update_item(self, item_id: UUID, name: str = None, price: float = None) -> ItemType:
        return ItemService.update_item(item_id, name=name, price=price)
    
    @strawberry.field
    def delete_item(self, item_id: UUID) -> bool:
        item = Item.objects.get(item_id=item_id)
        item.delete()
        return True

    @strawberry.mutation
    def join_receipt(self, receipt_id: UUID, user_id: UUID) -> bool:
        return ReceiptService.add_user_to_receipt(receipt_id, user_id)
    
    @strawberry.field
    def calculate_user_subtotal(self, user_id: UUID) -> float:
        return ClaimService.calculate_user_subtotal(user_id)
    
    @strawberry.field
    def calculate_user_tax(self, user_id: UUID, receipt_id: UUID) -> float:
        return ClaimService.calculate_user_tax(user_id, receipt_id)
    
    @strawberry.field
    def calculate_user_tip(self, user_id: UUID, receipt_id: UUID) -> float:
        return ClaimService.calculate_user_tip(user_id, receipt_id)

schema = strawberry.Schema(query=Query, mutation=Mutation)