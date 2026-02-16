import strawberry

@strawberry.type
class ClaimType:
    claim_id: str
    item_id: str
    user_id: str