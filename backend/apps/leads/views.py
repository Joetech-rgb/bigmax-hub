from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.campaigns.models import Campaign
from apps.resellers.models import Reseller
from .models import Lead


@api_view(["POST"])
@permission_classes([AllowAny])
def create_lead(request):
    d = request.data
    name = (d.get("full_name") or "").strip()
    phone = (d.get("phone") or "").strip()
    if not name or not phone:
        return Response({"detail": "Name and phone are required."}, status=400)
    if not d.get("consent"):
        return Response({"detail": "Consent is required."}, status=400)
    interest = d.get("interest") if d.get("interest") in ("Retail", "Wholesale", "Reseller") else "Retail"
    campaign = Campaign.objects.filter(code=d.get("video")).first() if d.get("video") else None
    reseller = None
    if d.get("reseller_ref"):
        reseller = Reseller.objects.filter(referral_code=d.get("reseller_ref"), status="approved").first()
    lead = Lead.objects.create(
        full_name=name, phone=phone, interest=interest,
        product_name=(d.get("product") or "")[:160],
        campaign=campaign, reseller=reseller, dpc_consent_at=timezone.now(),
    )
    return Response({"ref_code": lead.ref_code}, status=201)