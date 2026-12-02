from django.core.management.base import BaseCommand

from apps.catalog.models import Product

AVG = [4.9, 4.8, 4.7, 4.9, 4.6, 4.8, 4.7, 4.9]
CNT = [128, 96, 54, 210, 33, 71, 45, 88]


class Command(BaseCommand):
    help = "Give every product demo ratings so stars show on the shop"

    def handle(self, *args, **opts):
        n = 0
        for i, p in enumerate(Product.objects.all().order_by("id")):
            Product.objects.filter(pk=p.pk).update(
                rating_avg=AVG[i % len(AVG)], rating_count=CNT[i % len(CNT)])
            n += 1
        self.stdout.write(self.style.SUCCESS(f"Ratings set on {n} products"))