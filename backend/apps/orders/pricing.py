from decimal import Decimal

from django.utils import timezone

from apps.catalog.models import PromoCode

# Delivery fees by area. Change the "other" fee to your real rate.
AREAS = {
    "accra": ("Accra", Decimal("0")),
    "kumasi": ("Kumasi", Decimal("0")),
    "other": ("Other regions", Decimal("60")),
}


def _area(area):
    return AREAS.get(area, AREAS["other"])


def delivery_fee(area):
    return _area(area)[1]


def area_label(area):
    return _area(area)[0]


def apply_code(raw, subtotal):
    """Returns (code_obj or None, discount, message or None)."""
    code = (raw or "").strip().upper()
    zero = Decimal("0")
    if not code:
        return None, zero, None
    pc = PromoCode.objects.filter(code=code).first()
    if not pc or not pc.is_active:
        return None, zero, "That code is not valid."
    if pc.expires_at and pc.expires_at < timezone.now():
        return None, zero, "That code has expired."
    if pc.usage_limit is not None and pc.used_count >= pc.usage_limit:
        return None, zero, "That code has been fully used."
    if subtotal < pc.min_subtotal:
        return None, zero, f"Spend at least GHS {pc.min_subtotal:.0f} to use this code."
    if pc.discount_type == "PERCENT":
        d = subtotal * pc.discount_value / Decimal(100)
    else:
        d = pc.discount_value
    d = min(d, subtotal).quantize(Decimal("0.01"))
    return pc, d, f"Code applied: -GHS {d}"