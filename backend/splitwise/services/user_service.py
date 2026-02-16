from uuid import UUID
from typing import List
from decimal import Decimal
from django.db import transaction
from django.db.models import Prefetch, Q
from django.core.exceptions import ValidationError

from graphql.types import *
from graphql.inputs import ItemInput
from models import *
from services import ItemService

class UserService:
    # update user
    # input: user_id, name
    # output: updated user
    @staticmethod
    def update_user(user_id: UUID, name: str) -> User:
        try:
            user = User.objects.get(user_id=user_id)
            user.name = name
            user.save()
            return user
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")
    
    # get user
    # input: user_id
    # output: user info (name)
    @staticmethod
    def get_user(user_id: UUID) -> User:
        try:
            user = User.objects.get(user_id=user_id)
            return user
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")

    # get all receipts of a user
    # input: user_id
    # output: list of receipts (receipt_id, group_leader_id, name, subtotal, tax, tip, receipt_image_url)
    @staticmethod
    def get_receipts_by_user(user_id: UUID) -> List[Receipt]:
        try:
            user = User.objects.get(user_id=user_id)
            receipts = Receipt.objects.filter(
                Q(group_leader_id=user) | Q(users=user)
            ).distinct()
            return receipts
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")
        
    # create user
    # input: name
    # output: user object
    @staticmethod
    def create_user(name: str) -> User:

        # Check if name is empty
        if len(name) == 0:
            raise ValidationError("Cannot use empty name for user")

        try:
            user = User.objects.create(name=name)
            return user
        except Exception:
            raise ValidationError(f"Error creating user {name}")
