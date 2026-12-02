from django.urls import path
from . import views

urlpatterns = [
    path("storefront/opening/", views.opening_collage),
    path("storefront/promo/", views.storefront_promo),
    path("storefront/categories/", views.category_tiles),
    path("wholesale/", views.wholesale_list),
    path("products/", views.product_list),
    path("products/<slug:slug>/", views.product_detail),
]