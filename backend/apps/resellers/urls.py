from django.urls import path
from . import views

urlpatterns = [
    path("resellers/apply/", views.apply),
    path("reseller/login/", views.reseller_login),
    path("reseller/me/", views.reseller_me),
    path("reseller/products/", views.reseller_products),
    path("reseller/orders/", views.reseller_orders),
]