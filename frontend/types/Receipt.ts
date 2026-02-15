export interface Receipt {
    receiptId: string;
    name: string;
    subtotal: number;  
    tax: number;
    tip: number;
    receipt_image_url: string;
    groupLeaderId: {
        userId: string;
        name: string;
    };
    users: {
        userId: string;
        name: string;
    }[];
}
