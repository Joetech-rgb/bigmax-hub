from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from apps.accounts.models import Profile
from apps.campaigns.models import Campaign
from apps.catalog.models import Category, Product
from apps.resellers.models import Reseller

PRODUCTS = [
    ("hp-elitebook-840-g8", "HP EliteBook 840 G8 Core i7", 7500, "uk_used", "Core i7 11th Gen", "16GB DDR4", "512GB NVMe", "Excellent", "14-inch FHD", 6),
    ("macbook-air-m2", "MacBook Air M2", 8200, "new", "Apple M2", "8GB", "256GB SSD", "Excellent", "13.6-inch Retina", 4),
    ("dell-xps-13", "Dell XPS 13", 7100, "uk_used", "Core i7 10th Gen", "16GB", "512GB SSD", "Very Good", "13.4-inch FHD", 3),
    ("lenovo-thinkpad-x1", "Lenovo ThinkPad X1 Carbon", 6900, "uk_used", "Core i5 10th Gen", "16GB", "512GB SSD", "Very Good", "14-inch FHD", 5),
]
VIDEOS = {"14": "hp-elitebook-840-g8", "15": "macbook-air-m2", "16": "dell-xps-13", "17": "lenovo-thinkpad-x1"}


class Command(BaseCommand):
    help = "Create demo categories, products, campaigns and a test reseller"

    def handle(self, *args, **opts):
        cats = {}
        for slug, name in [("laptops", "Laptops"), ("phones", "Phones"), ("accessories", "Accessories")]:
            cats[slug], _ = Category.objects.get_or_create(slug=slug, defaults={"name": name})

        for slug, name, price, cond, cpu, ram, ssd, bat, disp, stock in PRODUCTS:
            retail = Decimal(price)
            Product.objects.update_or_create(
                slug=slug,
                defaults=dict(
                    name=name, category=cats["laptops"], condition=cond, cpu=cpu, ram=ram, ssd=ssd,
                    battery=bat, display=disp, retail_price=retail,
                    reseller_price=(retail * Decimal("0.92")).quantize(Decimal("0.01")), stock=stock,
                ),
            )

        for code, slug in VIDEOS.items():
            Campaign.objects.update_or_create(
                code=code,
                defaults=dict(title=f"Video {code}", platform="tiktok", status="published",
                              product=Product.objects.get(slug=slug)),
            )

        r, _ = Reseller.objects.get_or_create(
            referral_code="ama123",
            defaults=dict(full_name="Ama Test Reseller", phone="0240000000", city="Accra",
                          status="approved", commission_rate=Decimal("5")),
        )

        for u in get_user_model().objects.filter(is_superuser=True):
            Profile.objects.get_or_create(user=u, defaults={"role": "owner"})

        self.stdout.write(self.style.SUCCESS("Seeded. Test reseller code: ama123"))