import os
import json
import logging
import django_rq
from rq import get_current_job
from .receipt_parser import scan_receipt

logger = logging.getLogger(__name__)

def process_receipt_job(file_path):
    job = get_current_job()
    job_id = job.id

    connection = django_rq.get_connection('default')
    progress_key = f"receipt_progress:{job_id}"

    def stream_update(current_items):
        print(f"DEBUG: Broadcasting {len(current_items)} items to Redis key {progress_key}")
        
        data = {
            "items": current_items,
            "status": "processing",
            "totals": {} # Optional: include empty totals if not found yet
        }

        connection.set(progress_key, json.dumps(data), ex=3600)

    try:
        stream_update([])
        
        logger.info(f"--- Worker Started: Processing {file_path} ---")
        
        text, totals, items = scan_receipt(file_path, callback=stream_update)
        connection.set(progress_key, json.dumps({
            "text": text,
            "totals": totals,
            "items": items,
            "status": "finished"
        }), ex=3600)

        logger.info(f"OCR Job Complete for {file_path}")


    except Exception as e:
        logger.error(f"Error processing {file_path}: {e}")
        connection.set(progress_key, json.dumps({
            "status": "failed",
            "error": "Receipt scan failed. Please try again with a clearer image.",
            "items": []
        }), ex=3600)
        raise e
    finally:
        if os.path.exists(file_path):
            os.unlink(file_path)
            logger.info(f"Temp file deleted: {file_path}")

