# Agentic Search RFC 

### Objective: 
Before this feature, users can only find receipts by browsing a full list. There was no way to search for a receipt by what was on it. This can be problematic if the user remembers ordering a specific item, but cannot recall the receipt name or date.

### Implementation:
To implement this, we used rapidfuzz to score each item name against the query. Receipts that pass a certain similarity threshold are considered relevant.
- **Backend**: Each item on the receipt is ranked using fuzz_WRatio. A list of all relevant receipts are then returned.
- **Frontend**: The frontend is modified to track 2 state values (searchQuery and committedQuery). The state committedQuery is fired whenever the user presses the enter button and filter query is sent. Clearing the input resets committedQuery immediately without the user needing to click the enter button. If the search query returns an empty list, a "no results" message is shown.

### Out of scope:
- **Synonym Matching**: Searching for items like "Coke" does not display items like "Pepsi". A synonym map could be added later, but the current implementation does not have it.
- **Other Searches**: Currently the user can only search by item. Future iterations could allow searching by receipt name or date.

### Screenshots:
This is a screenshot of the feature working for the query "Chicken".

<br><img src="images/Agentic_Success.jpg" width=500><br>

This is a screenshot of a query that returns nothing.

<br><img src="images/Agentic_Error.jpg" width=500><br>