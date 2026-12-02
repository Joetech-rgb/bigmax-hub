from django.core.management.base import BaseCommand

from apps.catalog.models import Product, Promotion


class Command(BaseCommand):
    help = "Create one demo promotion so the shop banner shows"

    def handle(self, *args, **opts):
        if Promotion.objects.filter(is_active=True).exists():
            self.stdout.write("A promotion already exists. Manage it in Admin > Promotions.")
            return
        p = (Product.objects.filter(is_active=True).exclude(image="").order_by("-id").first()
             or Product.objects.filter(is_active=True).first())
        if not p:
            self.stdout.write("No products yet.")
            return
        Promotion.objects.create(badge_text="20% OFF PROMO", headline=p.name, product=p,
                                 discount_type="PERCENT", discount_value=20, is_active=True)
        self.stdout.write(self.style.SUCCESS(f"Promotion created on {p.name}"))