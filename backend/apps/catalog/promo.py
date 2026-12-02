from decimal import Decimal

from django.db.models import Q
from django.utils import timezone

from .models import Promotion


def live_qs():
    now = timezone.now()
    return (
        Promotion.objects.filter(is_active=True, product__is_active=True)
        .filter(Q(starts_at__isnull=True) | Q(starts_at__lte=now))
        .filter(Q(ends_at__isnull=True) | Q(ends_at__gte=now))
        .select_related("product__category")
        .order_by("id")
    )


def promo_map():
    # ordered by id ascending, so the newest promo for a product wins
    return {p.product_id: p for p in live_qs()}


def apply_promo(price, promo):
    if promo.discount_type == "PERCENT":
        new = price * (Decimal(100) - promo.discount_value) / Decimal(100)
    else:
        new = price - promo.discount_value
    return max(new, Decimal("0")).quantize(Decimal("0.01"))


def label(promo):
    v = promo.discount_value
    num = f"{v:.0f}" if v == v.to_integral() else f"{v:.2f}"
    return f"-{num}% PROMO" if promo.discount_type == "PERCENT" else f"-GHS {num} PROMO"


def effective_price(product, promos=None):
    promos = promo_map() if promos is None else promos
    pr = promos.get(product.pk)
    if pr:
        n = apply_promo(product.retail_price, pr)
        if n < product.retail_price:
            return n
    return product.retail_price


def state(pr):
    now = timezone.now()
    if not pr.is_active:
        return "off"
    if pr.starts_at and pr.starts_at > now:
        return "scheduled"
    if pr.ends_at and pr.ends_at < now:
        return "ended"
    return "live"