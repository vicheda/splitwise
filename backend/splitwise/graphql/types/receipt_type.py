import strawberry
from typing import List
from decimal import Decimal

# New linking for organization

from .user_type import UserType
from .item_type import ItemType

from ...models.item_model import Item

@strawberry.type
class ReceiptType:
    receipt_id: str
    # group_leader_id: UserType
    # users: List[UserType]
    name: str
    subtotal: Decimal
    tax: Decimal
    tip: Decimal
    receipt_image_url: str
    join_url: str
    receipt_date: str | None

    @strawberry.field
    def items(self) -> List[ItemType]:
        # This fetches the items linked to this receipt instance
        return Item.objects.filter(receipt_id=self.receipt_id)

    @strawberry.field
    def group_leader_id(self) -> UserType:
        return self.group_leader_id

    @strawberry.field
    def users(self) -> List[UserType]:
        return self.users.all()