from django.urls import path
from . import views

urlpatterns = [
    path("cart/quote/", views.quote),
    path("orders/checkout/", views.checkout),
    path("orders/<str:number>/status/", views.order_status),
]