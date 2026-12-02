from django.db.models import F
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.catalog.views import product_to_dict
from .models import Campaign, ClickEvent


@api_view(["GET"])
@permission_classes([AllowAny])
def campaign_detail(request, code):
    c = Campaign.objects.filter(code=code).select_related("product__category").first()
    if not c:
        return Response({"detail": "Not found"}, status=404)
    return Response({
        "code": c.code,
        "title": c.title,
        "platform": c.get_platform_display(),
        "product": product_to_dict(c.product, request) if c.product else None,
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def campaign_click(request, code):
    c = Campaign.objects.filter(code=code).first()
    if c:
        Campaign.objects.filter(pk=c.pk).update(clicks_count=F("clicks_count") + 1)
        ClickEvent.objects.create(campaign=c)
    return Response({"ok": True})