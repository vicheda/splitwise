# Create Receipt RFC 

### Objective: 
Implement creating a receipt through uploading an image of the receipt and processing it via OCR. 
- The user can only perform this task once they are logged in, and on the list of their receipts. 
- The user needs to enter a valid receipt name before uploading the receipt image. 
- A job is created and queued in Redis, which is how the frontend polls for the progress of the receipt.
- While polling, the items are checked and added to the receipt once they are processed.
- While processing the receipt, the user is shown a temporary loading skeleton. 
- Each item is processed one by one and loaded into an empty receipt while the user waits.
- Once the OCR processes, the user can edit, correct, or add new items as needed.
- The receipt is posted to the backend only upon submission of the receipt creation form.

### Implementation:
- **Scanning**: A separate /SCAN endpoint is made to handle receipt upload and scanning. The image is saved temporarily for OCR processing and a JSON response is returned with extracted content.
- **Tesseract**: We decided to use the tesseract engine to read the receipt. The image is preprocessed by enlarging it, converting to grayscale, and using CLAHE to enhance local contrast. Each item and its price is then parsed from the extracted content.
- **CreateReceiptPage**: Collects the receipt name and image from the user, and triggers OCR processing. It stores temporary data via sessionStorage and the user is navigated to the details page to adjust the receipt details.
- **CreateReceiptDetailsPage**: Reads the draft data from sessionStorage and shows the skeleton while the OCR is processing. The user can confirm or discard items listed by the OCR, add new items, and edit the subtotal, tax, and tip. The user then submits the finalized receipt.
- **Redis Queue**: Uses `django_rq` to offload computationally intensive OCR tasks from the main Django thread 
- **Polling**: Implemented a custom status endpoint (`/status/<job_id>`) that queries Redis in real-time. This enables UI Streaming, where the frontend can incrementally render parsed items as they are discovered by the worker, rather than waiting for the entire batch to finish

### Out of scope:
- **Handwritten Content**: The tesseract engine is unable to process handwritten tips, signatures, or notes on the receipt.
- **Poor Image Quality**: The tesseract engine currently struggles with crumpled receipts, blurry images, curved receipts, etc.
- **Logos / Brand Recognition**: The tesseract engine is currently configured to only extract text and cannot recognize logos or extract stylized fonts reliably.

<br><img src="images/Upload_Receipt_Sequence_Diagram.png" width=700><br>