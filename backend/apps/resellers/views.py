from django.conf import settings
from django.contrib.auth import get_user_model
from django.db.models import Sum
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.tokens import RefreshToken

from apps.catalog.models import Product
from apps.orders.models import Order, normalize_phone
from .models import Reseller
from .permissions import IsApprovedReseller

User = get_user_model()


@api_view(["POST"])
@permission_classes([AllowAny])
def apply(request):
    d = request.data
    name = (d.get("full_name") or "").strip()
    phone = normalize_phone((d.get("phone") or "").strip())
    if not name or len(phone) != 10 or not phone.startswith("0") or Reseller.objects.filter(phone=phone, status__in=["pending", "approved"]).exists():
        return Response({"detail": "Enter your name and a valid Ghana number (for example 024 000 0000). If you already applied, we will contact you on WhatsApp."}, status=400)
    Reseller.objects.create(
        full_name=name, phone=phone,
        city=(d.get("city") or "").strip(), social=(d.get("social") or "").strip(),
        dpc_consent_at=timezone.now(),
    )
    return Response({"ok": True}, status=201)


class LoginThrottle(ScopedRateThrottle):
    scope_attr = "throttle_scope"


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([LoginThrottle])
def reseller_login(request):
    ident = (request.data.get("identifier") or "").strip()
    pw = request.data.get("password") or ""
    user = None
    if "@" in ident:
        user = User.objects.filter(email__iexact=ident, reseller__isnull=False).first()
    else:
        n = normalize_phone(ident)
        for r in Reseller.objects.filter(user__isnull=False, status="approved").select_related("user"):
            if normalize_phone(r.phone) == n:
                user = r.user
                break
    ok = bool(user and user.check_password(pw) and user.reseller.status == "approved")
    if not ok:
        return Response({"detail": "Invalid details, or your account is not approved yet."}, status=401)
    refresh = RefreshToken.for_user(user)
    return Response({"access": str(refresh.access_token), "refresh": str(refresh)})


reseller_login.cls.throttle_scope = "login"


@api_view(["GET"])
@permission_classes([IsApprovedReseller])
def reseller_me(request):
    r = request.user.reseller
    Reseller.objects.filter(pk=r.pk).update(last_active_at=timezone.now())
    com = r.commissions.all()
    total = com.aggregate(s=Sum("amount_ghs"))["s"] or 0
    pending = com.filter(payout_status="pending").aggregate(s=Sum("amount_ghs"))["s"] or 0
    referrals = Order.objects.filter(reseller=r, payment_status="paid").count()
    return Response({
        "name": r.full_name, "code": r.referral_code, "rate": float(r.commission_rate),
        "earned": float(total), "group_url": settings.RESELLER_GROUP_URL, "pending": float(pending), "referrals": referrals,
    })


@api_view(["GET"])
@permission_classes([IsApprovedReseller])
def reseller_products(request):
    r = request.user.reseller
    out = []
    for p in Product.objects.filter(is_active=True).select_related("category"):
        out.append({
            "slug": p.slug, "name": p.name,
            "retail": float(p.retail_price), "wholesale": float(p.reseller_price),
            "commission": float((p.retail_price * r.commission_rate / 100).quantize(p.retail_price)),
            "stock": "Out of stock" if p.stock <= 0 else ("Low stock" if p.low_stock else "In stock"),
        })
    return Response(out)


@api_view(["GET"])
@permission_classes([IsApprovedReseller])
def reseller_orders(request):
    r = request.user.reseller
    rows = []
    qs = Order.objects.filter(reseller=r).select_related("commission").order_by("-created_at")[:200]
    for o in qs:
        com = getattr(o, "commission", None)
        rows.append({
            "order_number": o.order_number,
            "date": o.created_at.isoformat(),
            "customer": (o.customer_name.split() or ["Customer"])[0],
            "status": o.api_status,
            "total": float(o.total),
            "commission": float(com.amount_ghs) if com else None,
            "payout": com.payout_status if com else None,
        })
    return Response(rows)