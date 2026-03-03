import strawberry
from decimal import Decimal

@strawberry.type
class ItemType:
    item_id: str
    receipt_id: str
    name: str
    price: Decimal
    num_claims: int