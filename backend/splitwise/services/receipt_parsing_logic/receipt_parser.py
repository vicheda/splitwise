import re
import cv2
import platform
import pytesseract
import time
import sys
import json

def configure_tesseract():
    """
    **Purpose**
        This function helps configure Tesseract OCR engine.
    """
    # Check the system
    system = platform.system()

    if system == "Windows":
        ocr_engine_path = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
        pytesseract.pytesseract.tesseract_cmd = (ocr_engine_path)

    elif system == "Darwin":
        ocr_engine_path = "/opt/homebrew/bin/tesseract"
        pytesseract.pytesseract.tesseract_cmd = ocr_engine_path

    elif system == "Linux":
        ocr_engine_path = "/usr/bin/tesseract"
        pytesseract.pytesseract.tesseract_cmd = ocr_engine_path

    else:
        raise EnvironmentError("Unsupported OS")

def preprocess_image(image_path: str):

    # Read the image from the system and enlarge it (for better performance)
    image = cv2.imread(image_path)
    image = cv2.resize(image, None, fx=10, fy=10, interpolation=cv2.INTER_CUBIC)

    # Convert to grayscale
    gray_image = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

    # Use CLAHE to enhance local contrast
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
    contrast = clahe.apply(gray_image)

    _, thresh = cv2.threshold(
    contrast,
    0,
    255,
    cv2.THRESH_BINARY + cv2.THRESH_OTSU
    )
    return thresh

def extract_text(image):
    custom_config = r'--oem 3 --psm 6'
    text = pytesseract.image_to_string(image, config=custom_config)
    return text

def extract_totals(text: str):
    totals = {}

    total_match = re.search(r'Total\s*\$?([0-9]+\.[0-9]{2})', text, re.IGNORECASE)
    tax_match = re.search(r'Tax\s*\$?([0-9]+\.[0-9]{2})', text, re.IGNORECASE)
    subtotal_match = re.search(r'Subtotal\s*\$?([0-9]+\.[0-9]{2})', text, re.IGNORECASE)

    if total_match:
        totals["total"] = float(total_match.group(1))
    if tax_match:
        totals["tax"] = float(tax_match.group(1))
    if subtotal_match:
        totals["subtotal"] = float(subtotal_match.group(1))

    return totals

def extract_items(text: str, callback=None):
    items = []

    lines = text.split("\n")

    for line in lines:
        match = re.search(r'^(.{1,50}?)\s+([0-9]+\.[0-9]{2})$', line)
        if match:
            name = match.group(1).strip()
            # ignore lines that are mostly symbols
            if all(c in "*-=~ " for c in name):
                continue
            price = float(match.group(2))
            items.append({"name": name, "price": price, "quantity": 1})

            if callback:
                callback(items)
                time.sleep(1)
                
    return items

def scan_receipt(image_path: str, callback=None):
    configure_tesseract()
    processed = preprocess_image(image_path)
    text = extract_text(processed)

    totals = extract_totals(text)
    items = extract_items(text, callback=callback)

    return text, totals, items

# text, totals, items = scan_receipt("test_images/Receipt_3.jpg")
#print(items)

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Error: No image path provided.")
        sys.exit(1)
    configure_tesseract()
    image_path = sys.argv[1]
    text, totals, items = scan_receipt(image_path)
    print(json.dumps({
        "text": text,
        "totals": totals,
        "items": items
    }))