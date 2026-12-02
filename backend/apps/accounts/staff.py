import re
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Count, F, Sum
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from apps.audit.utils import log
from apps.campaigns.models import Campaign
from apps.catalog.models import Product
from apps.leads.models import Lead
from apps.orders.models import Order, OrderItem, normalize_phone
from apps.resellers.views import LoginThrottle
from .permissions import STAFF_ROLES, allow, role_of

SALES = allow("owner", "sales_agent")
ANY_STAFF = allow(*STAFF_ROLES)
User = get_user_model()


def bad(msg):
    return Response({"detail": msg}, status=400)


def wa_number(phone):
    d = normalize_phone(phone)
    return "233" + d[1:] if d.startswith("0") else d


# ---------------- login ----------------
@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([LoginThrottle])
def staff_login(request):
    ident = (request.data.get("identifier") or "").strip()
    pw = request.data.get("password") or ""
    qs = User.objects.filter(email__iexact=ident) if "@" in ident else User.objects.filter(username__iexact=ident)
    u = qs.first()
    if not (u and u.is_active and u.check_password(pw) and role_of(u) in STAFF_ROLES):
        return Response({"detail": "Invalid staff details."}, status=401)
    log(u, "staff_login", "User", u.pk)
    return Response({"access": str(RefreshToken.for_user(u).access_token), "role": role_of(u)})


staff_login.cls.throttle_scope = "login"


# ---------------- overview ----------------
@api_view(["GET"])
@permission_classes([SALES])
def overview(request):
    start = timezone.localtime().replace(hour=0, minute=0, second=0, microsecond=0)
    paid = Order.objects.filter(payment_status="paid")

    def rev(qs):
        return float(qs.aggregate(s=Sum("total"))["s"] or 0)

    last30 = paid.filter(paid_at__gte=start - timedelta(days=29))
    channels = [{"channel": r["channel"], "revenue": float(r["s"])}
                for r in last30.values("channel").annotate(s=Sum("total")).order_by("-s")]
    videos = [{"code": r["campaign__code"], "title": r["campaign__title"],
               "revenue": float(r["s"]), "orders": r["n"]}
              for r in last30.exclude(campaign=None).values("campaign__code", "campaign__title")
              .annotate(s=Sum("total"), n=Count("id")).order_by("-s")[:5]]
    untouched = Lead.objects.filter(stage="new", last_contacted_at__isnull=True).select_related("campaign").order_by("created_at")[:8]
    low = Product.objects.filter(is_active=True, stock__lte=F("low_stock_threshold")).order_by("stock")[:8]
    return Response({
        "today": rev(paid.filter(paid_at__gte=start)),
        "d7": rev(paid.filter(paid_at__gte=start - timedelta(days=6))),
        "d30": rev(last30),
        "open_leads": Lead.objects.filter(stage__in=["new", "contacted", "qualified"]).count(),
        "channels": channels,
        "videos": videos,
        "untouched": [{"id": l.pk, "ref_code": l.ref_code, "name": l.full_name,
                       "source": l.campaign.code if l.campaign else None,
                       "created_at": l.created_at.isoformat()} for l in untouched],
        "low_stock": [{"name": p.name, "stock": p.stock} for p in low],
    })


# ---------------- campaigns ----------------
def campaign_rows():
    leads = dict(Lead.objects.exclude(campaign=None).values_list("campaign_id").annotate(n=Count("id")))
    sales = {r["campaign_id"]: r for r in Order.objects.filter(payment_status="paid").exclude(campaign=None)
             .values("campaign_id").annotate(s=Sum("total"), n=Count("id"))}
    out = []
    for c in Campaign.objects.select_related("product").order_by("-created_at"):
        s = sales.get(c.pk)
        out.append({
            "id": c.pk, "code": c.code, "title": c.title, "platform": c.platform, "status": c.status,
            "clicks": c.clicks_count, "leads": leads.get(c.pk, 0),
            "orders": s["n"] if s else 0, "revenue": float(s["s"]) if s else 0,
            "product": ({"name": c.product.name, "price": float(c.product.retail_price),
                         "ram": c.product.ram, "ssd": c.product.ssd} if c.product else None),
        })
    return out


@api_view(["GET", "POST"])
@permission_classes([SALES])
def campaigns(request):
    if request.method == "GET":
        return Response(campaign_rows())
    d = request.data
    code = (d.get("code") or "").strip()
    if not code:
        nums = [int(c) for c in Campaign.objects.values_list("code", flat=True) if c.isdigit()]
        code = str(max(nums + [0]) + 1)
    if not re.fullmatch(r"[A-Za-z0-9-]{1,30}", code):
        return bad("Code can only use letters, numbers and dashes.")
    if Campaign.objects.filter(code=code).exists():
        return bad("That code is already used.")
    platform = d.get("platform") if d.get("platform") in dict(Campaign.PLATFORMS) else "tiktok"
    product = Product.objects.filter(slug=d.get("product")).first() if d.get("product") else None
    c = Campaign.objects.create(code=code, title=(d.get("title") or f"Video {code}")[:160],
                                platform=platform, product=product)
    log(request.user, "campaign_created", "Campaign", c.pk, {"code": code, "platform": platform})
    return Response({"id": c.pk, "code": code}, status=201)


@api_view(["POST"])
@permission_classes([SALES])
def campaign_publish(request, pk):
    c = Campaign.objects.filter(pk=pk).first()
    if not c:
        return Response({"detail": "Not found"}, status=404)
    c.status = "published"
    c.published_at = timezone.now()
    c.save(update_fields=["status", "published_at"])
    log(request.user, "campaign_published", "Campaign", c.pk, {"code": c.code})
    return Response({"ok": True})


# ---------------- leads ----------------
def lead_dict(l):
    return {
        "id": l.pk, "ref_code": l.ref_code, "name": l.full_name, "phone": l.phone, "wa": wa_number(l.phone),
        "interest": l.interest, "product": l.product_name, "stage": l.stage,
        "source": l.campaign.code if l.campaign else None,
        "reseller": l.reseller.referral_code if l.reseller else None,
        "created_at": l.created_at.isoformat(),
        "untouched": l.stage == "new" and l.last_contacted_at is None,
    }


@api_view(["GET"])
@permission_classes([SALES])
def leads(request):
    qs = Lead.objects.select_related("campaign", "reseller").order_by("-created_at")
    if request.query_params.get("stage"):
        qs = qs.filter(stage=request.query_params["stage"])
    return Response([lead_dict(l) for l in qs[:300]])


@api_view(["PATCH"])
@permission_classes([SALES])
def lead_update(request, pk):
    l = Lead.objects.filter(pk=pk).first()
    stage = request.data.get("stage")
    if not l:
        return Response({"detail": "Not found"}, status=404)
    if stage not in dict(Lead.STAGES):
        return bad("Invalid stage.")
    old = l.stage
    l.stage = stage
    if stage != "new" and not l.last_contacted_at:
        l.last_contacted_at = timezone.now()
    l.save(update_fields=["stage", "last_contacted_at"])
    log(request.user, "lead_stage_changed", "Lead", l.pk, {"from": old, "to": stage})
    return Response({"ok": True})


@api_view(["POST"])
@permission_classes([SALES])
def lead_record_sale(request, pk):
    l = Lead.objects.filter(pk=pk).select_related("campaign", "reseller").first()
    if not l:
        return Response({"detail": "Not found"}, status=404)
    d = request.data
    p = Product.objects.filter(slug=d.get("product"), is_active=True).first()
    try:
        qty = int(d.get("qty", 1))
    except (TypeError, ValueError):
        return bad("Invalid quantity.")
    method = d.get("method")
    if not p or qty < 1 or qty > 20 or method not in dict(Order.METHODS):
        return bad("Choose a product, quantity and payment method.")
    if p.stock < qty:
        return bad(f"Only {p.stock} of {p.name} in stock.")
    with transaction.atomic():
        o = Order.objects.create(
            channel="whatsapp", lead=l, campaign=l.campaign, reseller=l.reseller,
            customer_name=l.full_name, phone=l.phone,
            address=(d.get("address") or "").strip() or "Arranged on WhatsApp",
            payment_method=method, total=p.retail_price * qty,
        )
        OrderItem.objects.create(order=o, product=p, name=p.name, unit_price=p.retail_price, qty=qty)
        o.mark_paid()
        l.stage = "converted"
        if not l.last_contacted_at:
            l.last_contacted_at = timezone.now()
        l.save(update_fields=["stage", "last_contacted_at"])
    log(request.user, "whatsapp_sale_recorded", "Order", o.pk,
        {"lead": l.ref_code, "product": p.slug, "qty": qty, "total": str(o.total), "method": method})
    return Response({"order_number": o.order_number}, status=201)


# ---------------- orders ----------------
def order_row(o):
    return {
        "id": o.pk, "order_number": o.order_number, "channel": o.channel,
        "customer": o.customer_name, "phone": o.phone,
        "items": ", ".join(f"{i.name} x{i.qty}" for i in o.items.all()),
        "total": float(o.total), "method": o.payment_method,
        "payment_status": o.payment_status, "fulfilment_status": o.fulfilment_status,
        "source": o.campaign.code if o.campaign else None,
        "reseller": o.reseller.referral_code if o.reseller else None,
        "created_at": o.created_at.isoformat(),
    }


@api_view(["GET"])
@permission_classes([ANY_STAFF])
def orders(request):
    qs = Order.objects.select_related("campaign", "reseller").prefetch_related("items").order_by("-created_at")
    q = request.query_params
    if q.get("channel"):
        qs = qs.filter(channel=q["channel"])
    if q.get("payment"):
        qs = qs.filter(payment_status=q["payment"])
    return Response([order_row(o) for o in qs[:200]])


@api_view(["PATCH"])
@permission_classes([ANY_STAFF])
def order_update(request, pk):
    o = Order.objects.filter(pk=pk).first()
    status = request.data.get("fulfilment_status")
    if not o:
        return Response({"detail": "Not found"}, status=404)
    if status not in ("new", "packed", "out_for_delivery", "delivered"):
        return bad("Invalid status.")
    if o.payment_status != "paid":
        return bad("Only paid orders can move through fulfilment.")
    old = o.fulfilment_status
    o.fulfilment_status = status
    o.save(update_fields=["fulfilment_status"])
    log(request.user, "order_fulfilment_changed", "Order", o.pk, {"from": old, "to": status})
    return Response({"ok": True})


@api_view(["POST"])
@permission_classes([SALES])
def order_mark_paid(request, pk):
    o = Order.objects.filter(pk=pk).first()
    if not o:
        return Response({"detail": "Not found"}, status=404)
    if o.mark_paid():
        log(request.user, "manual_mark_paid", "Order", o.pk, {"total": str(o.total)})
    return Response({"ok": True})