from datetime import timedelta

from django.db.models import Count, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from apps.campaigns.models import Campaign, ClickEvent
from apps.leads.models import Lead
from apps.orders.models import Order
from .permissions import allow
from .staff2 import parse_range

SALES = allow("owner", "sales_agent")
LABELS = dict(Campaign.PLATFORMS)
LABELS["whatsapp"] = "WhatsApp"


def days_between(start, end):
    return [start + timedelta(days=i) for i in range((end - start).days + 1)]


def by_day(qs, field, **agg):
    return {r["d"]: r for r in qs.annotate(d=TruncDate(field)).values("d").annotate(**agg)}


@api_view(["GET"])
@permission_classes([SALES])
def trend(request):
    days = 30 if request.query_params.get("days") == "30" else 7
    end = timezone.localdate()
    start = end - timedelta(days=days - 1)
    paid = Order.objects.filter(payment_status="paid", paid_at__date__range=(start, end))
    rows = by_day(paid, "paid_at", n=Count("id"), s=Sum("total"))
    points = []
    for d in days_between(start, end):
        r = rows.get(d)
        points.append({"date": d.isoformat(), "revenue": float(r["s"]) if r else 0.0, "orders": r["n"] if r else 0})
    return Response({"days": days, "points": points})


@api_view(["GET"])
@permission_classes([SALES])
def channels(request):
    days = 7 if request.query_params.get("days") == "7" else 30
    end = timezone.localdate()
    start = end - timedelta(days=days - 1)
    paid = Order.objects.filter(payment_status="paid", paid_at__date__range=(start, end))
    totals = {"TikTok": [0.0, 0], "Instagram": [0.0, 0], "WhatsApp": [0.0, 0], "Direct Storefront": [0.0, 0]}
    for r in paid.values("campaign__platform", "channel").annotate(s=Sum("total"), n=Count("id")):
        if r["campaign__platform"]:
            key = LABELS.get(r["campaign__platform"], r["campaign__platform"])
        elif r["channel"] == "whatsapp":
            key = "WhatsApp"
        else:
            key = "Direct Storefront"
        t = totals.setdefault(key, [0.0, 0])
        t[0] += float(r["s"])
        t[1] += r["n"]
    grand = sum(v[0] for v in totals.values())
    out = [{"label": k, "revenue": round(v[0], 2), "orders": v[1],
            "share": round(v[0] / grand * 100, 1) if grand else 0.0} for k, v in totals.items()]
    out.sort(key=lambda x: x["revenue"], reverse=True)
    return Response({"days": days, "channels": out})


@api_view(["GET"])
@permission_classes([SALES])
def report_trend(request):
    start, end = parse_range(request.query_params)
    if (end - start).days > 366:
        start = end - timedelta(days=366)
    group = request.query_params.get("group")
    paid = Order.objects.filter(payment_status="paid", paid_at__date__range=(start, end))
    leads = Lead.objects.filter(created_at__date__range=(start, end))
    clicks = ClickEvent.objects.filter(created_at__date__range=(start, end))
    if group == "reseller":
        paid, leads, clicks = paid.exclude(reseller=None), leads.exclude(reseller=None), clicks.none()
    else:
        paid, leads = paid.exclude(campaign=None), leads.exclude(campaign=None)
    o = by_day(paid, "paid_at", n=Count("id"), s=Sum("total"))
    l = by_day(leads, "created_at", n=Count("id"))
    c = by_day(clicks, "created_at", n=Count("id"))
    first = ClickEvent.objects.order_by("created_at").values_list("created_at", flat=True).first()
    points = []
    for d in days_between(start, end):
        points.append({
            "date": d.isoformat(),
            "clicks": c[d]["n"] if d in c else 0,
            "leads": l[d]["n"] if d in l else 0,
            "orders": o[d]["n"] if d in o else 0,
            "revenue": float(o[d]["s"]) if d in o else 0.0,
        })
    return Response({"points": points,
                     "clicks_since": timezone.localtime(first).date().isoformat() if first else None})