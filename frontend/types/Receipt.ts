export interface Receipt {
  receiptID: string;
  name: string;
  subtotal: number;  
  tax: number;
  tip: number;
  receipt_image_url: string;
}
