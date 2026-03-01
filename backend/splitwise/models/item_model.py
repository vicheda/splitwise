import uuid
from django.db import models

# New linking for organization
from .receipt_model import Receipt

class Item(models.Model):
    item_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    receipt_id = models.ForeignKey(Receipt, on_delete=models.CASCADE, related_name='items')
    name = models.CharField(max_length=255)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    num_claims = models.IntegerField(default=0)