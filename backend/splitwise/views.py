import json
import traceback

from django.shortcuts import render

# OCR endpoint for receipt parsing instead of a Strawberry field since it involves file upload and is not a typical query/mutation
# /graphql endpoint: all data mutations and queries related to database operations
# /scan endpoint: only for receipt parsing logic, no database operations involved, returns text, totals, and items from the receipt image

import tempfile
import os
import django_rq
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from .services.receipt_parsing_logic.tasks import process_receipt_job
from django_rq.utils import get_connection
from rq.job import Job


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
        queue = django_rq.get_queue('default')
        job = queue.enqueue(process_receipt_job, temp_file_path)
        
        return JsonResponse({
            "message": "Receipt uploaded and processing started.",
            "job_id": job.id
        })
        # text, totals, items = process_receipt_job(temp_file_path)
        # return JsonResponse({
        #     "text": text,
        #     "totals": totals,
        #     "items": items
        # })
    except Exception as e:
        if os.path.exists(temp_file_path):
            os.unlink(temp_file_path)
        traceback.print_exc()  # prints full traceback to terminal
        return JsonResponse({'error': str(e)}, status=500)
    # finally:
    #     os.unlink(temp_file_path)

def get_job_status(request, job_id):
    connection = django_rq.get_connection('default')
    progress_data = connection.get(f"receipt_progress:{job_id}")

    if progress_data:
        return JsonResponse(json.loads(progress_data))

    try:
        job = Job.fetch(job_id, connection=connection)
    except Exception:
        return JsonResponse({'error': 'Job not found'}, status=404)
    
    if job.is_finished:
        return JsonResponse({
            'status': 'finished',
            'items': [],
            'totals': {}
        })
    elif job.is_failed:
        return JsonResponse({
            'status': 'failed',
            'error': 'Receipt scan failed. Please try again with a clearer image.',
            'items': []
        })
    else:
        return JsonResponse({'status': 'processing', 'items': []})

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