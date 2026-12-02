from django.urls import path
from . import views

urlpatterns = [
    path("campaigns/<str:code>/", views.campaign_detail),
    path("campaigns/<str:code>/click/", views.campaign_click),
]