import time
from .models import *
from .schema import *
from .service import *
from django.test import TestCase

# Test Helper Functions --------------------------------------------------------------------------------------------
class Test_Helper():

    def create_users(num_users):
        """
        Purpose:
            Creates the specified number of users and returns the IDs
            associated with those users

        Notes:
            - The ID at id[i] corresponds to a user with the name "User_i"
        """
        # Create the specified number of users and track IDs
        ids = []
        for i in range(num_users):
            name = f"User_{i}"
            user = UserService.create_user(name)
            ids.append(user.user_id)
            time.sleep(0.001)

        return ids

    def create_receipts(num_receipts):
        """
        Purpose:
            Creates the specified number of receipts and returns
            the IDs of the leaders, members, and receipts.

        Note:
            - The ID for receipt i's leader is leader_ids[i]
            - The IDs for receipt i's members are member_ids[0:i]
            - Receipt i has i number of items
                - Item j has a name of "Item_j"
                - Item j has a price of j
            - The tax and tip of receipt i is i.
        """
        # Create group leaders with name "Leader_i" and members with name "Member_i"
        leader_ids = []
        member_ids = []
        for i in range(num_receipts):
            leader = UserService.create_user(f"Leader_{i}")
            leader_ids.append(leader.user_id)

            member = UserService.create_user(f"Member_{i}")
            member_ids.append(member.user_id)
            time

        # Create the specified number of receipts
        receipt_ids = []
        for i in range(num_receipts):

            # Create the i items for the receipt
            items = []
            for j in range(i):
                item_name = f"Item_{j}"
                price = j
                quantity = 1
                items.append((item_name, price, quantity))

            # Create the receipt
            receipt = ReceiptService.create_receipt(group_leader_id = leader_ids[i],
                                                    name = f"Receipt_{i}",
                                                    items = items,
                                                    tax = i,
                                                    tip = i,
                                                    receipt_image_url = f"www.Receipt_{i}.com")
            receipt_ids.append(receipt.receipt_id)

            # Add i members to the receipt
            for j in range(i):
                member_id = member_ids[j]
                ReceiptService.add_user_to_receipt(receipt.receipt_id, member_id)

        return leader_ids, member_ids, receipt_ids

@strawberry.type
class ReceiptType:
    receipt_id: str
    group_leader_id: UserType
    users: List[UserType]
    name: str
    subtotal: Decimal
    tax: Decimal
    tip: Decimal
    receipt_image_url: str



# To run these tests, run these commands in terminal:
#   python manage.py makemigrations
#   python manage.py migrate
#   python manage.py test --keepdb
#
class Backend_Tests(TestCase):

    # Create User Tests ---------------------------------------------------------------------------------------------

    # Test 1: Create 10 users
    def test_create_user_1(self):
        
        # Create 10 users and track IDs
        num_users = 10
        ids = Test_Helper.create_users(num_users)

        # Check that only 10 users were made
        self.assertEqual(User.objects.count(), num_users)

        # Make sure IDs link back to correct user
        for i, id in enumerate(ids):
            user = UserService.get_user(id)
            self.assertTrue(user.user_id == id)
            self.assertTrue(user.name == f"User_{i}")

    # Test 2: Create user with empty name
    def test_create_user_2(self):

        # Expect ValidationError when trying to create a user with an empty name
        with self.assertRaisesMessage(ValidationError, "Cannot use empty name for user"):
            UserService.create_user("")

    # Update User Tests ---------------------------------------------------------------------------------------------

    # Test 1: Update every other user
    def test_update_user_1(self):

        # Create 10 users
        num_users = 10
        ids = Test_Helper.create_users(num_users)

        # Check that only 10 users were made
        self.assertTrue(User.objects.count() == num_users)

        # Update every other user
        for i, id in enumerate(ids):
            if i % 2 == 0:
                UserService.update_user(id, f"Updated_User_{i}")
        
        # Check if the names are all correct
        for i, id in enumerate(ids):
            user = UserService.get_user(id)
            if i % 2 == 0:
                self.assertTrue(user.name == f"Updated_User_{i}")
            else:
                self.assertTrue(user.name == f"User_{i}")

    # Test 2: Try updating user that doesn't exist
    def test_update_user_2(self):

        # Create 10 users
        num_users = 10
        ids = Test_Helper.create_users(num_users)

        # Get an invalid id
        invalid_id = 0
        while True:
            if invalid_id in ids:
                invalid_id += 1
            else:
                break

        # Update a user that doesn't exist
        with self.assertRaisesMessage(ValidationError, f"User {invalid_id} not found"):
            UserService.update_user(invalid_id, "THIS SHOULD NOT WORK")
    
    # Create Receipt Tests --------------------------------------------------------------------------------------------

    # Test 1: Create 10 receipts
    def test_create_receipt_1(self):

        # Create 10 receipts
        num_receipts = 10
        leader_ids, member_ids, receipt_ids = Test_Helper.create_receipts(num_receipts)

        # Verify the correct number of objects were created
        self.assertTrue(User.objects.count() == num_receipts * 2)
        self.assertTrue(Receipt.objects.count() == num_receipts)
        self.assertTrue(Item.objects.count() == (num_receipts // 2) * (num_receipts - 1))

        # Verify that each receipt is correct
        for i, receipt_id in enumerate(receipt_ids):

            # Get the receipt
            receipt = ReceiptService.get_receipt(receipt_id)

            self.assertTrue(leader_ids[i] == receipt.group_leader_id.user_id)
            self.assertTrue(f"Receipt_{i}" == receipt.name)
            self.assertTrue(i == receipt.tax)
            self.assertTrue(i == receipt.tip)
            self.assertTrue(f"www.Receipt_{i}.com" == receipt.receipt_image_url)

            # Check that the number of members is correct
            self.assertTrue(i + 1 == receipt.users.count())

            # Check subtotal
            expected_subtotal = sum(range(i))
            self.assertEqual(float(receipt.subtotal), float(expected_subtotal))
    
    # To Dos For Later:

        # We should NOT allow users to update subtotal without adding / removing / editing items
