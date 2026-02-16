import strawberry

@strawberry.type
class UserType:
    user_id: str
    name: str
