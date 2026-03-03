from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    # This captures the receipt_id from the URL: ws://localhost:8000/ws/receipt/123/
    re_path(r'ws/receipt/(?P<receipt_id>[a-f0-9-]+)/$', consumers.ReceiptConsumer.as_asgi()),
]