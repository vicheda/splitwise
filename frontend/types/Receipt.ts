export interface Receipt {
    receiptId: string;
    name: string;
    subtotal: number;  
    tax: number;
    tip: number;
    receiptImageUrl: string;
    //receiptDate: string;
    joinUrl: string;
    groupLeaderId: {
        userId: string;
        name: string;
    };
    users: {
        userId: string;
        name: string;
    }[];
}
