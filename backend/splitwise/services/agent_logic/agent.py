from rapidfuzz import fuzz, process
from ...models import Receipt, User, Item

def extract_database_info(user_id):
    """
    Purpose:
        Searches up the 
    """
    # Get all the receipts the user is attached to
    receipts = Receipt.objects.filter(users__user_id=user_id)
    receipt_item_lists = {}

    # For each receipt, get all the items and their names
    for receipt in receipts:
        receipt_id = receipt.receipt_id
        receipt_items = Item.objects.filter(receipt_id=receipt_id)
        receipt_item_lists[receipt_id] = [item.name for item in receipt_items]

    return receipt_item_lists

def filter_receipt(user_input, receipt_item_names, threshold):
    """
    Purpose:
        Given a user input and a list of receipt item names, find the best match using fuzzy matching.
    Input:
        user_input: str - the item name input by the user
        receipt_item_names: List[str] - a list of item names from the receipts
        threshold: int - the minimum score for a match to be considered valid
    Output:
        str or None - the best matching item name if above threshold, else None
    """
    best_match = process.extractOne(user_input, receipt_item_names, scorer=fuzz.WRatio)
    
    if best_match and best_match[1] > threshold:
        return best_match[0]
    return None

def 

if __name__ == "__main__":
    receipt_items = ["Coca-Cola", "Pepsi", "Orange Juice"]
    user_input = "Coke"

    # Find the best match
    best_match = process.extractOne(user_input, receipt_items, scorer=fuzz.WRatio)
    # Returns: ("Coca-Cola", 75.0, 0)  → (match, score, index)

    if best_match and best_match[1] > 50:  # 70 is your confidence threshold
        print(f"Matched '{user_input}' → '{best_match[0]}'")