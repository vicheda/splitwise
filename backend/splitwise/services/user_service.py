from uuid import UUID
from typing import List
from decimal import Decimal
from django.db import transaction
from django.db.models import Prefetch, Q
from django.core.exceptions import ValidationError

# from graphql.types import *
# from graphql.inputs import ItemInput
# from models import *
# from services import ItemService
from ..models.user_model import User
from ..models.receipt_model import Receipt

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
        
    # get user by username
    # input: username
    # output: user info (name)
    @staticmethod
    def get_user_by_username(username: str) -> User:
        try:
            user = User.objects.get(username=username)
            return user
        except User.DoesNotExist:
            raise ValidationError(f"User with username {username} not found")
    

    # get all receipts of a user
    # input: user_id
    # output: list of receipts (receipt_id, group_leader_id, name, subtotal, tax, tip, receipt_image_url)
    @staticmethod
    def get_receipts_by_user(user_id: UUID) -> List[Receipt]:
        try:
            user = User.objects.get(user_id=user_id)
            receipts = Receipt.objects.filter(
                Q(group_leader_id=user) | Q(users=user)
            ).distinct().order_by('-receipt_date')
            return receipts
        except User.DoesNotExist:
            raise ValidationError(f"User {user_id} not found")
    
    # get all receipts that the user is a group leader of
    # input: user_id
    # output: list of receipts (receipt_id, group_leader_id, name, subtotal, tax, tip, receipt_image_url)
    @staticmethod 
    def get_receipts_by_group_leader(group_leader: UUID) -> List[Receipt]:
        try:
            user = User.objects.get(user_id=group_leader)
            receipts = Receipt.objects.filter(
                Q(group_leader_id=user) | Q(users=user)
            ).distinct()
            return receipts
        except User.DoesNotExist:
            raise ValidationError(f"User {group_leader} not found")
        
    # create user
    # input: name, username
    # output: user object
    @staticmethod
    def create_user(name: str, username: str) -> User:

        # Check if name is empty
        if len(name) == 0:
            raise ValidationError("Cannot use empty name for user")
        if len(username) == 0:
            raise ValidationError("Cannot use empty username for user")
        if User.objects.filter(username=username).exists():
            raise ValidationError(f"User with username {username} already exists")

        try:
            user = User.objects.create(name=name, username=username)
            return user 
        except Exception:
            raise ValidationError(f"Error creating user {name}")
