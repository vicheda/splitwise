import uuid
from django.db import models

# New linking for organization
from .user_model import User

class Receipt(models.Model):
    receipt_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    group_leader_id = models.ForeignKey(User, on_delete=models.CASCADE, related_name='receipts_led')
    users = models.ManyToManyField(User, related_name='receipts') # Receipt-User Join Relationship Table
    name = models.CharField(max_length=255)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    tax = models.DecimalField(max_digits=10, decimal_places=2)
    tip = models.DecimalField(max_digits=10, decimal_places=2)
    receipt_image_url = models.URLField(max_length=200)
    join_url = models.URLField(max_length=200, blank=True, default='')
    receipt_date = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name