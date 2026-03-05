import os
import sys
import django

# Dynamically find backend root
base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
sys.path.insert(0, base_dir)

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from rapidfuzz import fuzz, process
from splitwise.models.user_model import User
from splitwise.models.item_model import Item
from splitwise.models.receipt_model import Receipt

def extract_user_receipts(user_id):
    """
    **Purpose**
        Searches up the receipts that the user is on. For each receipt,
        it gets the items on the receipt and their names. It returns a 
        dictionary mapping receipt IDs to lists of item names.
    
    **Input**
        - user_id: the ID of the user

    **Output**
        - receipt_item_lists: A dictionary where keys are receipt IDs and
                              values are lists of item names on those receipts.        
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

def check_receipt_relevance(user_input, receipt_item_names, threshold):
    """
    **Purpose**
        Given a user input and a list of receipt item names. If the receipt is 
        similar to the user input (meets the threshold), the function will 
        return True. Otherwise, it returns False.

    **Input**
        - user_input: The item name input by the user
        - receipt_item_names: A list of item names from the receipts
        - threshold: The minimum score for a match to be considered valid
    
    **Output**
        - Boolean (True if a match is found above the threshold, False otherwise)
    """
    # Check if the receipt has any items
    if not receipt_item_names:
        return False
    
    # Find the best match (item name, score, index)
    best_match = process.extractOne(user_input, receipt_item_names, scorer=fuzz.WRatio)
    score = best_match[1]

    # Check if the best match score meets the threshold
    if score >= threshold:
        return True
    else:
        return False

def find_relevant_receipts(user_input, user_id, threshold):
    """
    **Purpose**
        Checks if any receipt is relevant to the user input. Returns the a list
        of all IDs for the relevant receipts.

    **Input**
        - user_input: The item name input by the user
        - user_id: The ID of the user
        - threshold: The minimum score for a match to be considered valid
    
    **Output**
        - relevant_receipt_ids: A list of receipt IDs that are relevant to the user input
    """
    relevant_receipt_ids = []
    receipt_item_lists = extract_user_receipts(user_id)

    for receipt_id, item_names in receipt_item_lists.items():
        if check_receipt_relevance(user_input, item_names, threshold):
            relevant_receipt_ids.append(receipt_id)
            
            print("--------------------------------------------------")
            print("Receipt ID:", receipt_id)
            print("Items:")
            for item in item_names:
                print("-", item)

    return relevant_receipt_ids
