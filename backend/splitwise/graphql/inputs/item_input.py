import strawberry
from decimal import Decimal

@strawberry.input
class ItemInput:
    name: str
    price: Decimal