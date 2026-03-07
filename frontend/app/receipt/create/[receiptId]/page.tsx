"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useMutation } from "@apollo/client/react";
import { useRouter } from "next/navigation";
import { CREATE_RECEIPT } from "@/graphql/mutations/receipt";
import { GET_RECEIPTS_BY_USER } from "@/graphql/queries/receipt";
import { FormField } from "@/components/molecules/form-field";
import { Button } from "@/components/atoms/button";
import { Item } from "@/types/Item";
import { LoadingSkeleton } from "@/components/molecules/loading-skeleton";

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
        <div className="flex flex-col gap-2 rounded border border-[var(--border)] p-3">
            <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">Scanned — review &amp; confirm</p>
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
            <div className="flex flex-wrap gap-2">
                <Button
                    variant="primary"
                    onClick={() => onAdd({ itemId: item.itemId, name, price: parseFloat(price), numClaims: 0 })}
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
    const [tax, setTax] = useState("");
    const [tip, setTip] = useState("");


    // state for adding items
    const [confirmedItems, setConfirmedItems] = useState<Item[]>([]);
    const subtotal = confirmedItems.reduce((sum, item) => sum + item.price, 0).toFixed(2);
    const [ocrItems, setOcrItems] = useState<Item[]>([]);
    const [itemName, setItemName] = useState("");
    const [itemPrice, setItemPrice] = useState("");
    const [isProcessing, setIsProcessing] = useState(true);
    const [ocrError, setOcrError] = useState("");
    const showParsingSkeleton = isProcessing && !ocrError;

    // handles storing the current user that's logged in
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

    // load the logged in user from session storage
    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            const parsed = JSON.parse(storedUser);
            setCurrentUserId(parsed.id);
        }
    }, []);

useEffect(() => {
    console.log("Stage 1: useEffect triggered");
    let interval: NodeJS.Timeout;

    const fetchOcrStatus = async (jobId: string) => {
        console.log("Stage 3: Fetching status for:", jobId);
        try {
            const response = await fetch(`http://127.0.0.1:8000/status/${jobId}/`);
            if (!response.ok) {
                throw new Error("Unable to fetch scan status.");
            }
            const data = await response.json();
            console.log("Stage 4: Data received:", data);

            if (data.status === "failed") {
                setOcrError(data.error || "Receipt scan failed. You can continue by adding items manually.");
                setIsProcessing(false);
                clearInterval(interval);
                return;
            }

            if (data.items) {
                console.log("UI received items count:", data.items.length); // DEBUG LOG
                setOcrItems(prev => {
                    if (data.items.length === prev.length) return prev;
                    return data.items.map((item: any, index: number) => ({
                        ...item,
                        itemId: prev[index]?.itemId || `ocr-${index}`
                    }));
                });
            }

            if (data.totals) {
                if (data.totals.tax) setTax(String(data.totals.tax));
                if (data.totals.tip) setTip(String(data.totals.tip));
            }

            if (data.status === "finished") {
                setIsProcessing(false);
                clearInterval(interval);
            }
        } catch (err) {
            console.error("Fetch Error:", err);
            setOcrError("Unable to get scan results right now. You can add items manually.");
            setIsProcessing(false);
            clearInterval(interval);
        }
    };

    const init = () => {
        const raw = sessionStorage.getItem("receiptDraft");
        console.log("Stage 2: Session storage raw value:", raw);
        
        if (!raw) {
            console.warn("No receiptDraft found in sessionStorage!");
            setIsProcessing(false);
            return;
        }

        const draft = JSON.parse(raw);
        if (draft.name) setName(draft.name);
        if (draft.jobId) {
            // setIsProcessing(false); 
            // Start polling immediately
            fetchOcrStatus(draft.jobId); 
            interval = setInterval(() => fetchOcrStatus(draft.jobId), 1000);
        } else {
            console.warn("receiptDraft exists but has no jobId!");
            setIsProcessing(false);
        }
    };

    init();
    return () => clearInterval(interval);
}, []);
    // prefill form if coming from upload with OCR data
    // useEffect(() => {
    //     const checkDraft = () => {
    //         const raw = sessionStorage.getItem("receiptDraft");
    //         if (!raw) return;

    //         const draft = JSON.parse(raw);
    //         if (draft.name) setName(draft.name);
    //         if (draft.processing) {
    //             setIsProcessing(true);
    //             return;
    //         }
    //         setIsProcessing(false);

    //         // if ocr error
    //         if (draft.error) {
    //             setOcrError(draft.error);
    //             return;
    //         }

    //         if (draft.totals?.subtotal) setSubtotal(String(draft.totals.subtotal));
    //         if (draft.totals?.tax) setTax(String(draft.totals.tax));
    //         if (draft.items?.length) { // give each item a temporary ID to allow for accurate adding and discarding OCR items 
    //             setOcrItems(
    //                 draft.items.map((item: Item) => ({
    //                     ...item,
    //                     itemId: item.itemId ?? crypto.randomUUID(),
    //                 }))
    //             );
    //         }

    //         sessionStorage.removeItem("receiptDraft");
    //     };

    //     checkDraft();
    //     const interval = setInterval(checkDraft, 500);
    //     return () => clearInterval(interval);
    // }, []);
    
    const handleOcrAdd = (item: Item, itemId: string) => {
        setConfirmedItems((prev) => [...prev, item]);
        setOcrItems((prev) => prev.filter((i) => i.itemId !== itemId));
    };

    const handleOcrDiscard = (itemId: string) => {
        setOcrItems((prev) => prev.filter((i) => i.itemId !== itemId));
    };

    const handleManualAdd = () => {
        if (!itemName || !itemPrice) return;
        setConfirmedItems((prev) => [...prev, { itemId: crypto.randomUUID(), name: itemName, price: parseFloat(itemPrice), numClaims: 0 }]);
        setItemName("");
        setItemPrice("");
    };

    const handleRemoveConfirmed = (itemId: string) => {
        setConfirmedItems((prev) => prev.filter((i) => i.itemId !== itemId));
    };

    type CreateReceiptVars = {
        groupLeaderId: string;
        name: string;
        items: Array<{
            name: string;
            price: number;
        }>;
        subtotal: number;
        tax: number;
        tip: number;
        receiptImageUrl: string;
    };
    type CreateReceiptResult = {
        createReceipt: { id: string; name: string };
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
            // create a temporary placeholder receipt to show skeleton
            sessionStorage.setItem("creatingReceipt", JSON.stringify({
                name,
                subtotal: parseFloat(subtotal) || 0,
                tax: parseFloat(tax) || 0,
                tip: parseFloat(tip) || 0,
            }));

            // start the mutation (don't wait, will refetch when done)
            createReceipt({
                variables: {
                    groupLeaderId: currentUserId,
                    name,
                    items: confirmedItems.map(({ name, price }) => ({ name, price })),
                    subtotal: parseFloat(subtotal) || 0,
                    tax: parseFloat(tax) || 0,
                    tip: parseFloat(tip) || 0,
                    receiptImageUrl: "https://example.com/receipt.jpg"
                },
            });

            // redirect immediately
            router.push('/');
        } catch (err) {
            console.error("Error creating receipt:", err);
        }
    };

    return (
        <div className="mx-auto max-w-[900px] px-5 pt-8 pb-10">
            <div className="flex flex-col gap-5 rounded-xl border border-[var(--border)] p-5">
                <header className="flex flex-col gap-2">
                    <Link href="/receipt/create" className="text-sm text-gray-500 mb-2">Go back</Link>
                    <h1 className="text-2xl font-bold">Receipt Details</h1>
                </header>

                {ocrError && <p className="error">{ocrError}</p>}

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
                </section>

                <section className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-semibold">Review Scanned Items</h2>
                    </div>
                    {(ocrItems.length > 0 || showParsingSkeleton) && (
                        <div className="grid gap-3 md:grid-cols-2">
                            {ocrItems.map((item) => (
                                <OcrItemCard
                                    key={item.itemId}
                                    item={item}
                                    onAdd={(edited) => handleOcrAdd(edited, item.itemId!)}
                                    onDiscard={() => handleOcrDiscard(item.itemId!)}
                                />
                            ))}
                            {showParsingSkeleton && <LoadingSkeleton />}
                        </div>
                    )}
                    {!isProcessing && ocrItems.length === 0 && (
                        <p className="text-sm text-gray-500">No items scanned. You can add items manually below.</p>
                    )}
                </section>

                <section className="flex flex-col gap-3">
                    <h2 className="text-base font-semibold">Add Items</h2>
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
                    <Button variant="secondary" onClick={handleManualAdd} disabled={isProcessing}>Add Item</Button>
                </section>

                {confirmedItems.length > 0 && (
                    <section className="flex flex-col gap-3">
                        <h2 className="text-base font-semibold">Confirmed Items ({confirmedItems.length})</h2>
                        <ul className="flex flex-col gap-2">
                            {confirmedItems.map((item) => (
                                <li key={item.itemId} className="flex items-center justify-between">
                                    <span>{item.name} — ${item.price.toFixed(2)}</span>
                                    <Button variant="danger" onClick={() => handleRemoveConfirmed(item.itemId!)}>Remove</Button>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                <div className="actions">
                    <Button variant="primary" onClick={handleCreate} disabled={isProcessing || loading}>
                        {loading ? "Creating..." : "Create Receipt"}
                    </Button>
                    {error && <p>Error creating receipt: {error.message}</p>}
                </div>
            </div>
        </div>
    );
}