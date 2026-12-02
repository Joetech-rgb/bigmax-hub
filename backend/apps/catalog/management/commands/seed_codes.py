from decimal import Decimal

from django.core.management.base import BaseCommand

from apps.catalog.models import PromoCode


class Command(BaseCommand):
    help = "Create demo promo codes"

    def handle(self, *args, **opts):
        PromoCode.objects.update_or_create(code="WELCOME10", defaults=dict(
            discount_type="PERCENT", discount_value=Decimal("10"), is_active=True))
        PromoCode.objects.update_or_create(code="SAVE50", defaults=dict(
            discount_type="FIXED", discount_value=Decimal("50"), min_subtotal=Decimal("1000"), is_active=True))
        self.stdout.write(self.style.SUCCESS("Codes ready: WELCOME10 (10%), SAVE50 (GHS 50 off over GHS 1000)"))