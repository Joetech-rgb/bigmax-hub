from decimal import Decimal, InvalidOperation

from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from apps.audit.utils import log
from apps.catalog.models import Product, Promotion
from apps.catalog.promo import apply_promo, state
from .permissions import allow

SALES = allow("owner", "sales_agent")


def bad(m):
    return Response({"detail": m}, status=400)


def fmt(dt):
    return timezone.localtime(dt).strftime("%Y-%m-%dT%H:%M") if dt else ""


def to_dict(pr):
    after = apply_promo(pr.product.retail_price, pr)
    return {
        "id": pr.pk, "badge_text": pr.badge_text, "headline": pr.headline,
        "product": pr.product.slug, "product_name": pr.product.name,
        "price": float(pr.product.retail_price), "price_after": float(after),
        "discount_type": pr.discount_type, "discount_value": float(pr.discount_value),
        "cta_url": pr.cta_url, "starts_at": fmt(pr.starts_at), "ends_at": fmt(pr.ends_at),
        "is_active": pr.is_active, "state": state(pr),
    }


def parse_dt(v):
    if not v:
        return None
    d = parse_datetime(str(v))
    if not d:
        raise ValueError("Invalid date.")
    return timezone.make_aware(d) if timezone.is_naive(d) else d


def fill(pr, d):
    headline = (d.get("headline") or "").strip()[:120]
    prod = Product.objects.filter(slug=d.get("product"), is_active=True).first()
    if not headline or not prod:
        raise ValueError("A headline and a product are required.")
    t = d.get("discount_type")
    if t not in ("PERCENT", "FIXED"):
        raise ValueError("Choose a discount type.")
    try:
        v = Decimal(str(d.get("discount_value"))).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError):
        raise ValueError("Invalid discount value.")
    if v <= 0:
        raise ValueError("Discount must be above zero.")
    if t == "PERCENT" and v > 90:
        raise ValueError("A percent discount cannot be above 90.")
    if t == "FIXED" and v >= prod.retail_price:
        raise ValueError("A fixed discount must be less than the product price.")
    cta = (d.get("cta_url") or "").strip()[:200]
    if cta and not (cta.startswith("/") or cta.startswith("https://")):
        raise ValueError("The button link must start with / or https://")
    s, e = parse_dt(d.get("starts_at")), parse_dt(d.get("ends_at"))
    if s and e and e <= s:
        raise ValueError("The end date must be after the start date.")
    pr.badge_text = (d.get("badge_text") or "").strip()[:60] or "PROMO"
    pr.headline, pr.product, pr.discount_type, pr.discount_value = headline, prod, t, v
    pr.cta_url, pr.starts_at, pr.ends_at = cta, s, e
    if "is_active" in d:
        pr.is_active = bool(d["is_active"])


def audit_data(pr):
    return {"badge": pr.badge_text, "product": pr.product.slug, "type": pr.discount_type,
            "value": str(pr.discount_value), "active": pr.is_active}


@api_view(["GET", "POST"])
@permission_classes([SALES])
def promotions(request):
    if request.method == "GET":
        return Response({
            "products": [{"slug": p.slug, "name": p.name, "price": float(p.retail_price)}
                         for p in Product.objects.filter(is_active=True).order_by("name")],
            "promotions": [to_dict(p) for p in Promotion.objects.select_related("product").order_by("-id")],
        })
    pr = Promotion()
    try:
        fill(pr, request.data)
    except ValueError as e:
        return bad(str(e))
    pr.save()
    log(request.user, "promotion_created", "Promotion", pr.pk, audit_data(pr))
    return Response({"id": pr.pk}, status=201)


@api_view(["PATCH", "DELETE"])
@permission_classes([SALES])
def promotion_detail(request, pk):
    pr = Promotion.objects.select_related("product").filter(pk=pk).first()
    if not pr:
        return Response({"detail": "Not found"}, status=404)
    if request.method == "DELETE":
        log(request.user, "promotion_deleted", "Promotion", pr.pk, audit_data(pr))
        pr.delete()
        return Response({"ok": True})
    before = audit_data(pr)
    try:
        fill(pr, request.data)
    except ValueError as e:
        return bad(str(e))
    pr.save()
    log(request.user, "promotion_updated", "Promotion", pr.pk, {"from": before, "to": audit_data(pr)})
    return Response({"ok": True})