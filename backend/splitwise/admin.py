from django.contrib import admin
from .models import User, Receipt, Item, Claims

# Register your models here.

admin.site.register(User)
admin.site.register(Receipt)
admin.site.register(Item)
admin.site.register(Claims)