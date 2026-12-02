from django.urls import path
from . import views

urlpatterns = [path("payments/webhook/", views.webhook)]