"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useApolloClient } from "@apollo/client/react";
import { GET_RECEIPT, GET_RECEIPT_ITEMS, GET_RECEIPTS_BY_USER } from "@/graphql/queries/receipt";
import { UPDATE_RECEIPT, CREATE_ITEM, UPDATE_ITEM, DELETE_ITEM } from "@/graphql/mutations/receipt";
import { Receipt } from "@/types/Receipt";
import { Item } from "@/types/Item";
import { FormField } from "@/components/molecules/form-field";
import { LoadingSkeleton } from "@/components/molecules/loading-skeleton";
import { Button } from "@/components/atoms/button";
import Link from "next/link";
import UserChecklist from "../molecules/member-checklist";

type ReceiptQuery = {
    getReceipt: Receipt;
};

type ReceiptItemsQuery = {
    getReceiptItems: Item[];
};

export default function EditReceipt({
    receiptId,
}: {
    receiptId: string;
}) {
    // form state
    const [name, setName] = useState("");
    const [users, setUsers] = useState<string[]>([]);
    const [tax, setTax] = useState("");
    const [tip, setTip] = useState("");

    // item editing state
    const [editedItems, setEditedItems] = useState<Item[]>([]);
    const [deletedItemIds, setDeletedItemIds] = useState<string[]>([]);

    // new item state
    const [newItemName, setNewItemName] = useState("");
    const [newItemPrice, setNewItemPrice] = useState("");
    const [pendingNewItems, setPendingNewItems] = useState<{ name: string; price: number }[]>([]);

    // track whether initial data has been loaded
    const [initialized, setInitialized] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const router = useRouter();
    const client = useApolloClient();

    // queries
    const {
        data: receiptData,
        loading: receiptLoading,
        error: receiptError,
    } = useQuery<ReceiptQuery>(GET_RECEIPT, {
        variables: { receiptId },
    });

    const {
        data: itemsData,
        loading: itemsLoading,
    } = useQuery<ReceiptItemsQuery>(GET_RECEIPT_ITEMS, {
        variables: { receiptId },
    });

    // mutations
    const [updateReceipt, { loading: updating }] = useMutation(UPDATE_RECEIPT);
    const [createItem] = useMutation(CREATE_ITEM);
    const [updateItem] = useMutation(UPDATE_ITEM);
    const [deleteItem] = useMutation(DELETE_ITEM);

    // initialize form state once data is loaded
    useEffect(() => {
        if (!initialized && receiptData && itemsData) {
            const receipt = receiptData.getReceipt;
            setName(receipt.name);
            setUsers(receipt.users.map((u) => u.userId));
            setTax(receipt.tax?.toString() ?? "");
            setTip(receipt.tip?.toString() ?? "");
            setEditedItems(itemsData.getReceiptItems.map((item) => ({ ...item })));
            setInitialized(true);
        }
    }, [receiptData, itemsData, initialized]);

    if (receiptLoading || itemsLoading || isSaving) return <LoadingSkeleton />;
    if (receiptError) return <p>Error in loading receipt to edit</p>;

    const receipt = receiptData!.getReceipt;

    // computed subtotal from edited existing items + pending new items
    const existingSubtotal = editedItems
        .filter((item) => !deletedItemIds.includes(item.itemId))
        .reduce((sum, item) => sum + parseFloat(String(item.price)), 0);
    const newSubtotal = pendingNewItems.reduce((sum, item) => sum + parseFloat(String(item.price)), 0);
    const subtotal = Number(existingSubtotal + newSubtotal).toFixed(2);

    // handlers
    const handleEditItemField = (itemId: string, field: "name" | "price", value: string) => {
        setEditedItems((prev) =>
            prev.map((item) =>
                item.itemId === itemId
                    ? { ...item, [field]: value }
                    : item
            )
        );
    };

    const formatCurrencyInput = (value: string) => {
        // Remove all non-digits
        const digits = value.replace(/\D/g, "");
        if (!digits) return "";
        
        // Convert to a number and shift decimal 2 places left
        const amount = (parseInt(digits) / 100).toFixed(2);
        return amount;
    };

    const handleDeleteItem = (itemId: string) => {
        setDeletedItemIds((prev) => [...prev, itemId]);
    };

    const handleAddPendingItem = () => {
        if (!newItemName || !newItemPrice) return;
        setPendingNewItems((prev) => [...prev, { name: newItemName, price: parseFloat(newItemPrice) }]);
        setNewItemName("");
        setNewItemPrice("");
    };

    const handleRemovePendingItem = (index: number) => {
        setPendingNewItems((prev) => prev.filter((_, i) => i !== index));
    };

    const toggleUser = (userId: string) => {
        setUsers((prev) =>
            prev.includes(userId)
                ? prev.filter((id) => id !== userId)
                : [...prev, userId]
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        try {
            // Get current user for refetch queries
            const storedUser = localStorage.getItem("user");
            const currentUserId = storedUser ? JSON.parse(storedUser).id : null;

            // 1. Update receipt name, users
            await updateReceipt({
                variables: {
                    receiptId,
                    name,
                    users,
                    tax: parseFloat(tax) || 0,
                    tip: parseFloat(tip) || 0,
            },
            refetchQueries: currentUserId ? [
                { query: GET_RECEIPTS_BY_USER, variables: { userId: currentUserId } }
            ] : [],
            });

            // 2. Delete removed items
            for (const itemId of deletedItemIds) {
                await deleteItem({ variables: { itemId } });
            }

            // 3. Update edited existing items (only those not deleted)
            const originalItems = itemsData!.getReceiptItems;
            for (const edited of editedItems) {
                if (deletedItemIds.includes(edited.itemId)) continue;
                const original = originalItems.find((i) => i.itemId === edited.itemId);
                if (original && (original.name !== edited.name || String(original.price) !== String(edited.price))) {
                    await updateItem({
                        variables: {
                            itemId: edited.itemId,
                            name: edited.name,
                            price: parseFloat(String(edited.price)),
                        },
                    });
                }
            }

            // 4. Create new items
            for (const newItem of pendingNewItems) {
                await createItem({
                    variables: {
                        receiptId,
                        name: newItem.name,
                        price: parseFloat(String(newItem.price)),
                    },
                });
            }

            // 5. Force refetch before navigating so the details page shows fresh data
            await client.refetchQueries({ include: [GET_RECEIPT, GET_RECEIPT_ITEMS] });

            router.push(`/receipt/${receiptId}`);
        } catch (err) {
            console.error("Failed to update receipt:", err);
            setIsSaving(false);
        }
    };

    // items to display (existing minus deleted)
    const visibleItems = editedItems.filter((item) => !deletedItemIds.includes(item.itemId));

    return (
        <div className="mx-auto max-w-[900px] px-5 pt-8 pb-10">
            <div className="flex flex-col gap-5 rounded-xl border border-[var(--border)] p-5">
                <header className="flex flex-col gap-2">
                    <Link href={`/receipt/${receiptId}`} className="text-sm text-gray-500 mb-2">Go back</Link>
                    <h1 className="text-2xl font-bold">Edit Receipt: {receipt.name}</h1>
                </header>

                <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                    {/* receipt name */}
                    <section className="flex flex-col gap-3">
                        <FormField
                            label="Receipt Name"
                            value={name}
                            id="receipt-name"
                            onChange={setName}
                            type="input"
                            placeholder="Receipt name"
                        />
                    </section>

                    {/* subtotal / tax / tip */}
                    <section className="grid gap-3 md:grid-cols-3">
                        <div className="flex flex-col gap-1">
                            <label className="text-sm font-medium">Subtotal</label>
                            <div className="rounded border border-[var(--border)] bg-[var(--bg-muted)] px-3 py-2 text-sm text-[var(--text-muted)]">
                                ${subtotal}
                            </div>
                        </div>
                        <FormField
                            label="Tax"
                            value={tax}
                            onChange={(val) => setTax(formatCurrencyInput(val))}
                            type="input"
                            placeholder="0.00"
                            id="receipt-tax"
                        />
                        <FormField
                            label="Tip"
                            value={tip}
                            onChange={(val) => setTip(formatCurrencyInput(val))}
                            type="input"
                            placeholder="0.00"
                            id="receipt-tip"
                        />
                    </section>

                    {/* existing items */}
                    {visibleItems.length > 0 && (
                        <section className="flex flex-col gap-3">
                            <h2 className="text-base font-semibold">Existing Items ({visibleItems.length})</h2>
                            <ul className="flex flex-col gap-2">
                                {visibleItems.map((item) => (
                                    <li key={item.itemId} className="flex items-center gap-3 rounded border border-[var(--border)] p-3">
                                        <div className="flex-1 flex flex-col gap-2 md:flex-row md:gap-3">
                                            <FormField
                                                label="Name"
                                                value={item.name}
                                                onChange={(val) => handleEditItemField(item.itemId, "name", val)}
                                                type="input"
                                                placeholder="Item name"
                                                id={`edit-item-name-${item.itemId}`}
                                            />
                                            <FormField
                                                label="Price"
                                                value={item.price.toString()}
                                                onChange={(val) => {
                                                    const formatted = formatCurrencyInput(val);
                                                    handleEditItemField(item.itemId, "price", formatted);
                                                }}
                                                type="input"
                                                placeholder="0.00"
                                                id={`edit-item-price-${item.itemId}`}
                                            />
                                        </div>
                                        <Button variant="danger" type="button" onClick={() => handleDeleteItem(item.itemId)}>Remove</Button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {/* add new items */}
                    <section className="flex flex-col gap-3">
                        <h2 className="text-base font-semibold">Add Items</h2>
                        <FormField
                            label="Item Name"
                            value={newItemName}
                            onChange={setNewItemName}
                            type="input"
                            placeholder="Enter item name"
                            id="new-item-name"
                        />
                        <FormField
                            label="Item Price"
                            value={newItemPrice}
                            onChange={setNewItemPrice}
                            type="input"
                            placeholder="Enter item price"
                            id="new-item-price"
                        />
                        <Button variant="secondary" type="button" onClick={handleAddPendingItem}>Add Item</Button>
                    </section>

                    {/* pending new items */}
                    {pendingNewItems.length > 0 && (
                        <section className="flex flex-col gap-3">
                            <h2 className="text-base font-semibold">New Items ({pendingNewItems.length})</h2>
                            <ul className="flex flex-col gap-2">
                                {pendingNewItems.map((item, index) => (
                                    <li key={index} className="flex items-center justify-between">
                                        <span>{item.name} — ${item.price.toFixed(2)}</span>
                                        <Button variant="danger" type="button" onClick={() => handleRemovePendingItem(index)}>Remove</Button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {/* receipt members */}
                    <section className="flex flex-col gap-3">
                        <h2 className="text-base font-semibold">Receipt Members</h2>
                        <UserChecklist
                            users={receiptData!.getReceipt.users}
                            selectedUsers={users}
                            onToggle={toggleUser}
                        />
                    </section>

                    {/* submit */}
                    <div className="actions">
                        <Button
                            variant="primary"
                            type="submit"
                            disabled={updating || isSaving}
                        >
                            Save Changes
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
