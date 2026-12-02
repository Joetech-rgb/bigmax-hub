from decimal import Decimal

from django.core.management.base import BaseCommand

from apps.catalog.models import Product


class Command(BaseCommand):
    help = "Give products without bulk tiers placeholder prices (4% and 8% under retail)"

    def handle(self, *args, **opts):
        n = 0
        for p in Product.objects.all():
            if (p.wholesale_tiers_json or {}).get("t3"):
                continue
            t3 = (p.retail_price * Decimal("0.96")).quantize(Decimal("1"))
            t6 = (p.retail_price * Decimal("0.92")).quantize(Decimal("1"))
            p.wholesale_tiers_json = {"t3": str(t3.quantize(Decimal("0.01"))), "t6": str(t6.quantize(Decimal("0.01")))}
            p.save(update_fields=["wholesale_tiers_json"])
            n += 1
        self.stdout.write(self.style.SUCCESS(f"Placeholder tiers set on {n} products. Edit them in Admin > Products."))