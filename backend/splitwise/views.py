import traceback

from django.shortcuts import render

# OCR endpoint for receipt parsing instead of a Strawberry field since it involves file upload and is not a typical query/mutation
# /graphql endpoint: all data mutations and queries related to database operations
# /scan endpoint: only for receipt parsing logic, no database operations involved, returns text, totals, and items from the receipt image

import tempfile
import os
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from .services.receipt_parsing_logic.receipt_parser import scan_receipt

@csrf_exempt
def scan_receipt_view(request):
    print("Method:", request.method)
    print("FILES:", request.FILES)
    
    file = request.FILES.get('receiptImage')
    if not file:
        return JsonResponse({'error': 'No file uploaded'}, status=400)
    
    with tempfile.NamedTemporaryFile(delete=False, suffix=".jpg") as temp_file:
        for chunk in file.chunks():
            temp_file.write(chunk)
        temp_file_path = temp_file.name
    try:
        text, totals, items = scan_receipt(temp_file_path)
        return JsonResponse({
            "text": text,
            "totals": totals,
            "items": items
        })
    except Exception as e:
        traceback.print_exc()  # prints full traceback to terminal
        return JsonResponse({'error': str(e)}, status=500)
    finally:
        os.unlink(temp_file_path)

# @csrf_exempt
# def scan_receipt_view(request):
#     file = request.FILES.get('receiptImage')
#     if not file:
#         return JsonResponse({'error': 'No file uploaded'}, status=400)
   
#     with tempfile.NamedTemporaryFile(delete=False, suffix=".jpg") as temp_file:
#         for chunk in file.chunks():
#             temp_file.write(chunk)
#         temp_file_path = temp_file.name
#     try:
#         text, totals, items = scan_receipt(temp_file_path)
#         return JsonResponse({
#             "text": text,
#             "totals": totals,
#             "items": items
#         })
#     except Exception as e:
#         return JsonResponse({'error': str(e)}, status=500)
#     finally:
#         os.unlink(temp_file_path)