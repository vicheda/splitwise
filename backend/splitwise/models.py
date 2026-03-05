from django.db import models
import uuid

# from .models.user_model import User
# from .models.receipt_model import Receipt
# from .models.item_model import Item
# from .models.claims_model import Claims

# Create your models here.
class User(models.Model):
    user_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    username = models.CharField(max_length=255)

    def __str__(self):
        return self.name
    
class Receipt(models.Model):
    receipt_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    group_leader_id = models.ForeignKey(User, on_delete=models.CASCADE, related_name='receipts_led')
    users = models.ManyToManyField(User, related_name='receipts') # Receipt-User Join Relationship Table
    name = models.CharField(max_length=255)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    tax = models.DecimalField(max_digits=10, decimal_places=2)
    tip = models.DecimalField(max_digits=10, decimal_places=2)
    receipt_image_url = models.URLField(max_length=200)
    join_url = models.URLField(max_length=200)


    def __str__(self):
        return self.name

class Item(models.Model):
    item_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    receipt_id = models.ForeignKey(Receipt, on_delete=models.CASCADE, related_name='items')
    name = models.CharField(max_length=255)
    price = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        return self.name
    
class Claims(models.Model):
    claim_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    item_id = models.ForeignKey(Item, on_delete=models.CASCADE, related_name='claims')
    user_id = models.ForeignKey(User, on_delete=models.CASCADE, related_name='claims')

    def __str__(self):
        return f"{self.user_id} claims {self.amount_claimed} for {self.item.name}"