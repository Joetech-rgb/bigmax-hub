from django.core.management.base import BaseCommand

from apps.catalog.models import Category

CATS = [
    ("laptops", "Laptops"),
    ("phones", "Phones"),
    ("accessories", "Accessories"),
    ("smartwatch", "Smartwatch"),
    ("windows-pcs", "Windows PCs"),
    ("macbooks", "MacBooks"),
    ("chargers", "Chargers"),
    ("mifi", "MiFi"),
]


class Command(BaseCommand):
    help = "Create or rename the storefront categories"

    def handle(self, *args, **opts):
        for slug, name in CATS:
            Category.objects.update_or_create(slug=slug, defaults={"name": name})
        self.stdout.write(self.style.SUCCESS("Categories ready: " + ", ".join(n for _, n in CATS)))