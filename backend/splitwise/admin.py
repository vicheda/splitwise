from django.contrib import admin
#from .models import User, Receipt, Item, Claims
from .models.user_model import User
from .models.receipt_model import Receipt
from .models.item_model import Item
from .models.claims_model import Claims

# Register your models here.

admin.site.register(User)
admin.site.register(Receipt)
admin.site.register(Item)
admin.site.register(Claims)