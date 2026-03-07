"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

from django.contrib import admin
from django.urls import path
from splitwise import views
from splitwise.views import scan_receipt_view
from splitwise.views import get_job_status
from strawberry.django.views import GraphQLView
import splitwise.schema as schema
from django.views.decorators.csrf import csrf_exempt

urlpatterns = [
    path("admin/", admin.site.urls),
    path('graphql/', csrf_exempt(GraphQLView.as_view(schema=schema.schema))),
    path('scan/', csrf_exempt(scan_receipt_view), name='scan_receipt'),
    path('status/<str:job_id>/', views.get_job_status, name='get_job_status'),
]
