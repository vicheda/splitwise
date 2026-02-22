import uuid
from django.db import models
from .item_model import Item
from .user_model import User

class Claims(models.Model):
    claim_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    item_id = models.ForeignKey(Item, on_delete=models.CASCADE, related_name='claims')
    user_id = models.ForeignKey(User, on_delete=models.CASCADE, related_name='claims')

    def __str__(self):
        return f"{self.user_id} claims {self.amount_claimed} for {self.item.name}"