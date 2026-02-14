/*
class Receipt(models.Model):
    receipt_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    group_leader_id = models.ForeignKey(User, on_delete=models.CASCADE, related_name='receipts_led')
    users = models.ManyToManyField(User, related_name='receipts') # Receipt-User Join Relationship Table
    name = models.CharField(max_length=255)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    tax = models.DecimalField(max_digits=10, decimal_places=2)
    tip = models.DecimalField(max_digits=10, decimal_places=2)
    receipt_image_url = models.URLField(max_length=200)

*/

import { Receipt } from '@/types/Receipt';
import { Item } from  '@/types/Item';

type ReceiptDetailsProps = {
    receipt: Receipt; 
    items: Item[];     
};

export default function ReceiptDetails({ receipt, items }: ReceiptDetailsProps) {
    return (
        <div>
            {/* receipt name */}
            <h1>{receipt.name}</h1>

            {/* edit and delete buttons */}
            <section>
                <a href={`/receipt/edit/${receipt.receiptId}`}>Edit</a>
                {/* */}
                {/* TODO: add functionality to this button */}
                {/* */}
                <button>Delete</button>
            </section>

            {/* receipt members */}
            <section>
                <h2>List of Members</h2>
                <p>Group Leader: {receipt.groupLeaderId.name}</p>
                <ul>
                    {receipt.users.map((user) => (
                        <li key={user.userId}>{user.name}</li>
                    ))}
                </ul>
            </section>

            {/* receipt items */}
            {/* */}
            {/* TODO: link this with claims */}
            {/* */}
            <section>
                <h2>List of Items</h2>
                <ul>
                    {items.map((item) => (
                        <li key={item.itemId}>{item.name}</li>
                    ))}
                </ul>
            </section>

        </div>
    )
};