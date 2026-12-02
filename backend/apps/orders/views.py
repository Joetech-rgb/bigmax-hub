from decimal import Decimal

from django.db import transaction
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.campaigns.models import Campaign
from apps.catalog.models import Product
from apps.catalog.promo import effective_price, promo_map
from apps.payments import services as pay_services
from apps.resellers.models import Reseller
from .models import Order, OrderItem, normalize_phone
from .pricing import apply_code, area_label, delivery_fee

METHODS = {"mtn", "telecel", "at", "card"}
SEP = " \u00b7 "


def order_to_dict(o):
    return {
        "order_number": o.order_number,
        "status": o.api_status,
        "total": float(o.total),
        "discount": float(o.discount),
        "delivery": float(o.delivery_fee),
        "items": [
            {"slug": i.product.slug if i.product else "", "name": i.name,
             "price": float(i.unit_price), "qty": i.qty}
            for i in o.items.select_related("product")
        ],
        "name": o.customer_name,
        "phone": o.phone,
        "address": o.address,
        "method": o.payment_method,
        "source": o.campaign.code if o.campaign else None,
        "ref": o.reseller.referral_code if o.reseller else None,
        "created_at": int(o.created_at.timestamp() * 1000),
    }


def bad(msg):
    return Response({"detail": msg}, status=400)


def clean_variant(p, raw):
    raw = (raw or "").strip()
    if not raw:
        return ""
    v = p.variants_json or {}
    allowed = set(v.get("storage", [])) | {c["name"] for c in v.get("colors", [])}
    parts = [x.strip() for x in raw.split(SEP)]
    if len(parts) > 2 or any(x not in allowed for x in parts):
        return None
    return SEP.join(parts)


def build_cart(d):
    raw = {}
    for it in d.get("items") or []:
        if not isinstance(it, dict):
            return None, "Invalid item."
        try:
            qty = int(it.get("qty", 1))
        except (TypeError, ValueError):
            return None, "Invalid quantity."
        if qty < 1 or qty > 20 or not it.get("slug"):
            return None, "Invalid item."
        key = (str(it["slug"]), str(it.get("variant") or ""))
        raw[key] = raw.get(key, 0) + qty
    if not raw:
        return None, "Your bag is empty."

    slugs = {k[0] for k in raw}
    products = {p.slug: p for p in Product.objects.filter(slug__in=slugs, is_active=True)}
    if len(products) != len(slugs):
        return None, "Some items are no longer available."

    merged, per = {}, {}
    for (slug, variant), qty in raw.items():
        v = clean_variant(products[slug], variant)
        if v is None:
            return None, "That storage or colour option is not available."
        merged[(slug, v)] = merged.get((slug, v), 0) + qty
        per[slug] = per.get(slug, 0) + qty
    for slug, qty in per.items():
        if products[slug].stock < qty:
            return None, f"Not enough stock for {products[slug].name}."

    promos = promo_map()
    lines = [{"product": products[s], "variant": v, "qty": q, "price": effective_price(products[s], promos)}
             for (s, v), q in merged.items()]
    return lines, None


def price_cart(d):
    lines, err = build_cart(d)
    if err:
        return None, err
    subtotal = sum((l["price"] * l["qty"] for l in lines), Decimal("0"))
    code, discount, message = apply_code(d.get("promo_code"), subtotal)
    delivery = delivery_fee(d.get("area"))
    return {
        "lines": lines, "subtotal": subtotal, "discount": discount, "delivery": delivery,
        "total": subtotal - discount + delivery, "code": code, "message": message,
    }, None


@api_view(["POST"])
@permission_classes([AllowAny])
def quote(request):
    p, err = price_cart(request.data)
    if err:
        return bad(err)
    code_in = (request.data.get("promo_code") or "").strip()
    return Response({
        "lines": [{"key": l["product"].slug + (("::" + l["variant"]) if l["variant"] else ""),
                   "price": float(l["price"]), "qty": l["qty"]} for l in p["lines"]],
        "subtotal": float(p["subtotal"]), "discount": float(p["discount"]),
        "delivery": float(p["delivery"]), "total": float(p["total"]),
        "promo": ({"code": p["code"].code if p["code"] else code_in.upper(),
                   "ok": bool(p["code"]), "message": p["message"]} if code_in else None),
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def checkout(request):
    d = request.data
    name = (d.get("name") or "").strip()
    phone = (d.get("phone") or "").strip()
    address = (d.get("address") or "").strip()
    method = d.get("method")
    if not (name and phone and address) or method not in METHODS:
        return bad("Missing or invalid fields.")

    p, err = price_cart(d)
    if err:
        return bad(err)
    if (d.get("promo_code") or "").strip() and not p["code"]:
        return bad(p["message"])

    campaign = Campaign.objects.filter(code=d.get("video")).first() if d.get("video") else None
    reseller = None
    if d.get("reseller_ref"):
        reseller = Reseller.objects.filter(referral_code=d.get("reseller_ref"), status="approved").first()

    with transaction.atomic():
        order = Order.objects.create(
            channel="reseller" if reseller else "storefront",
            campaign=campaign, reseller=reseller,
            customer_name=name, phone=phone, email=(d.get("email") or "").strip(),
            address=f"{address} ({area_label(d.get('area'))})", payment_method=method,
            discount=p["discount"], delivery_fee=p["delivery"],
            promo_code=p["code"].code if p["code"] else "",
        )
        for l in p["lines"]:
            label = f"{l['product'].name} ({l['variant']})" if l["variant"] else l["product"].name
            OrderItem.objects.create(order=order, product=l["product"], name=label,
                                     unit_price=l["price"], qty=l["qty"])
        order.total = p["total"]
        order.save(update_fields=["total"])

    extra = pay_services.start_payment(order)
    order.refresh_from_db()
    data = order_to_dict(order)
    data.update(extra)
    return Response(data, status=201)


@api_view(["GET"])
@permission_classes([AllowAny])
def order_status(request, number):
    o = Order.objects.filter(order_number__iexact=number).first()
    phone = request.query_params.get("phone", "")
    if not o or not phone or normalize_phone(phone) != normalize_phone(o.phone):
        return Response({"detail": "Not found"}, status=404)
    pay_services.reconcile(o)
    o.refresh_from_db()
    return Response(order_to_dict(o))