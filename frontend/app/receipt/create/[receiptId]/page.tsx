"use client";

import { useState, useEffect} from "react";
import Link from "next/link";
import { useMutation } from "@apollo/client/react";
import {useRouter} from "next/navigation";
import { CREATE_RECEIPT } from "@/graphql/mutations/receipt";
import { GET_RECEIPTS_BY_USER } from "@/graphql/queries/receipt";
import { FormField } from "@/components/molecules/form-field";
import { Button } from "@/components/atoms/button";
import { Item } from "@/types/Item";

// each OCR item that allows user to edit details and confirm or discard
function OcrItemCard({
    item,
    onAdd,
    onDiscard,
}: {
    item: Item;
    onAdd: (item: Item) => void;
    onDiscard: () => void;
}) {
    const [name, setName] = useState(item.name);
    const [price, setPrice] = useState(item.price.toString());

    return (
        <div>
            <p>Scanned — review &amp; confirm</p>
            <FormField
                label="Item Name"
                value={name}
                onChange={setName}
                type="input"
                placeholder="Item name"
                id={`ocr-name-${item.name}`}
            />
            <FormField
                label="Price"
                value={price}
                onChange={setPrice}
                type="input"
                placeholder="0.00"
                id={`ocr-price-${item.name}`}
            />
            <div>
                <Button
                    variant="primary"
                    onClick={() => onAdd({ itemId: item.itemId, name, price: parseFloat(price) })}
                >
                    Add Item
                </Button>
                <Button variant="danger" onClick={onDiscard}>
                    Discard
                </Button>
            </div>
        </div>
    );
}

export default function CreateReceiptDetailsPage() {
    const router = useRouter();
    const [name, setName] = useState("");
    const [subtotal, setSubtotal] = useState("");
    const [tax, setTax] = useState("");
    const [tip, setTip] = useState("");

    // state for adding items
    const [confirmedItems, setConfirmedItems] = useState<Item[]>([]);
    const [ocrItems, setOcrItems] = useState<Item[]>([]);
    const [itemName, setItemName] = useState("");
    const [itemPrice, setItemPrice] = useState("");
    const [isProcessing, setIsProcessing] = useState(true);

    // handles storing the current user that's logged in
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

    // load the logged in user from session storage
    useEffect(() => {
        const storedUser = sessionStorage.getItem("user");
        if (storedUser) {
            const parsed = JSON.parse(storedUser);
            setCurrentUserId(parsed.id);
        }
    }, []);

    // prefill form if coming from upload with OCR data
    useEffect(() => {
        const checkDraft = () => {
            const raw = sessionStorage.getItem("receiptDraft");
            if (!raw) return;

            const draft = JSON.parse(raw);
            if (draft.name) setName(draft.name);
            if (draft.processing) {
                setIsProcessing(true);
                return;
            }
            setIsProcessing(false);

            if (draft.totals?.subtotal) setSubtotal(String(draft.totals.subtotal));
            if (draft.totals?.tax) setTax(String(draft.totals.tax));
            if (draft.items?.length) { // give each item a temporary ID to allow for accurate adding and discarding OCR items 
                setOcrItems(
                    draft.items.map((item: Item) => ({
                        ...item,
                        itemId: item.itemId ?? crypto.randomUUID(),
                    }))
                );
            }

            sessionStorage.removeItem("receiptDraft");
        };

        checkDraft();
        const interval = setInterval(checkDraft, 500);
        return () => clearInterval(interval);
    }, []);
    
    const handleOcrAdd = (item: Item, itemId: string) => {
        setConfirmedItems((prev) => [...prev, item]);
        setOcrItems((prev) => prev.filter((i) => i.itemId !== itemId));
    };

    const handleOcrDiscard = (itemId: string) => {
        setOcrItems((prev) => prev.filter((i) => i.itemId !== itemId));
    };

    const handleManualAdd = () => {
        if (!itemName || !itemPrice) return;
        setConfirmedItems((prev) => [...prev, { itemId: crypto.randomUUID(), name: itemName, price: parseFloat(itemPrice) }]);
        setItemName("");
        setItemPrice("");
    };

    const handleRemoveConfirmed = (itemId: string) => {
        setConfirmedItems((prev) => prev.filter((i) => i.itemId !== itemId));
    };

    type CreateReceiptVars = {
        groupLeaderId: string;
        name: string;
        items: Item[];
        subtotal: number;
        tax: number;
        tip: number;
        receiptImageUrl: string;
    };
    type CreateReceiptResult = {
        createReceipt: {id: string;name: string };
    };

    const [createReceipt, { loading, error }] = useMutation<CreateReceiptResult, CreateReceiptVars>(
        CREATE_RECEIPT,
        {
            refetchQueries: [{ query: GET_RECEIPTS_BY_USER, variables: { userId: currentUserId } }],
            awaitRefetchQueries: true,
        }
    );

    const handleCreate = async () => {
        // check if the user id exists
        if (!currentUserId) {
            console.error("User not loaded yet.");
            return;
        }
        
        try {
            await createReceipt({
                variables: {
                    groupLeaderId: currentUserId,
                    name,
                    items: confirmedItems.map(({ name, price }) => ({ name, price })),
                    subtotal: parseFloat(subtotal) || 0,
                    tax: parseFloat(tax) || 0,
                    tip: parseFloat(tip) || 0,
                    receiptImageUrl: "https://example.com/receipt.jpg",
                },
            });
            router.push('/');
        } catch (err) {
            console.error("Error creating receipt:", err);
        }
    };

    // show a skeleton if we are still processing the OCR 
    if (isProcessing) {
    return (
        <div className="upload-receipt-page">
            <h1>Processing Receipt...</h1>

            <div className="animate-pulse space-y-4">
                <div className="h-10 bg-gray-300 rounded w-1/2"></div>
                <div className="h-10 bg-gray-300 rounded w-1/3"></div>
                <div className="h-10 bg-gray-300 rounded w-1/4"></div>

                <div className="h-32 bg-gray-200 rounded"></div>
                <div className="h-32 bg-gray-200 rounded"></div>
            </div>
        </div>
    );
}

    return (
        <div className="upload-receipt-page">
            <Link href="/receipt/create">Go back</Link>
            <h1>Receipt Details</h1>
            
            <FormField
                label="Subtotal"
                value={subtotal}
                onChange={setSubtotal}
                type="input"
                placeholder="0.00"
                id="receipt-subtotal"
            />
            <FormField
                label="Tax"
                value={tax}
                onChange={setTax}
                type="input"
                placeholder="0.00"
                id="receipt-tax"
            />
            <FormField
                label="Tip"
                value={tip}
                onChange={setTip}
                type="input"
                placeholder="0.00"
                id="receipt-tip"
            />

            {/* add items */}
            {ocrItems.length > 0 && (
                <section className="ocr-items-section">
                    <h2>Review Scanned Items ({ocrItems.length} remaining)</h2>
                    <div>
                        {ocrItems.map((item) => (
                            <OcrItemCard
                                key={item.itemId}
                                item={item}
                                onAdd={(edited) => handleOcrAdd(edited, item.itemId!)}
                                onDiscard={() => handleOcrDiscard(item.itemId!)}
                            />
                        ))}
                    </div>
                </section>
            )}

            <section className="add-items-section">
                <h2>Add Items</h2>
                <FormField
                    label="Item Name"
                    value={itemName}
                    onChange={setItemName}
                    type="input"
                    placeholder="Enter item name"
                    id="item-name"
                />
                <FormField
                    label="Item Price"
                    value={itemPrice}
                    onChange={setItemPrice}
                    type="input"
                    placeholder="Enter item price"
                    id="item-price"
                />
                <Button variant="secondary" onClick={handleManualAdd}>Add Item</Button>
            </section>

            {/* list of added items */}
            {confirmedItems.length > 0 && (
                <section className="confirmed-items-section">
                    <h2> Confirmed Items ({confirmedItems.length})</h2>
                    <ul>
                        {confirmedItems.map((item) => (
                            <li key={item.itemId}>
                                <span>{item.name}-${item.price.toFixed(2)}</span>
                                <Button variant="danger" onClick={() => handleRemoveConfirmed(item.itemId!)}>Remove</Button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            
            <div className="actions">
                <Button variant="primary" onClick={handleCreate}>
                    {loading ? "Creating..." : "Create Receipt"}
                </Button>
                {error && <p>Error creating receipt: {error.message}</p>}
            </div>
        </div>
    );
}