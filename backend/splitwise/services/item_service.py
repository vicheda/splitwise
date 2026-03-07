from uuid import UUID
from django.core.exceptions import ValidationError
from decimal import Decimal

# New linking for organization
from ..models.receipt_model import Receipt
from ..models.item_model import Item

class ItemService:

    # update item
    # input: item_id, name, price
    # output: updated item
    @staticmethod
    def update_item(item_id: UUID, name: str = None, price: Decimal = None) -> Item:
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
    @staticmethod
    def get_item(item_id: UUID) -> Item:
        try:
            item = Item.objects.get(item_id=item_id)
            return item
        except Item.DoesNotExist:
            raise ValidationError(f"Item {item_id} not found")
        
    # create item
    # input: receipt_id, name, price
    # output: the created Item
    @staticmethod
    def create_item(receipt_id: UUID, name: str, price: Decimal) -> Item:
        try:
            item = Item.objects.create(receipt_id=Receipt.objects.get(receipt_id=receipt_id), name=name, price=price)
            return item
        except Exception as e:
            raise ValidationError(f"Failed to create item: {e}")

    # delete item
    # input: item_id
    # output: boolean indicating success
    @staticmethod
    def delete_item(item_id: UUID) -> bool:
        try:
            item = Item.objects.get(item_id=item_id)
            item.delete()
            return True
        except Item.DoesNotExist:
            raise ValidationError(f"Item {item_id} not found")
    