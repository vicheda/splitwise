from django.db import models
import uuid

# Create your models here.
class Receipt(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    item_ids = models.JSONField('Item', related_name='receipts') # <-- need to verify this field type for storing list of item ids
    name = models.CharField(max_length=255)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    tax = models.DecimalField(max_digits=10, decimal_places=2)
    tip = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        return self.name
    
class User(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)

    def __str__(self):
        return self.name
    
class Item(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    price = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        return self.name
    
class Claims(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    item = models.ForeignKey(Item, on_delete=models.CASCADE, related_name='claims')
    user_id = models.UUIDField(foreign_key=True)
    amount_claimed = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        return f"{self.user_id} claims {self.amount_claimed} for {self.item.name}"