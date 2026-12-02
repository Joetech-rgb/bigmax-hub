from django.core.management.base import BaseCommand

from apps.catalog.models import Product, Promotion


class Command(BaseCommand):
    help = "Fix the casing and junk spec text on the iPhone listing"

    def handle(self, *args, **opts):
        p = Product.objects.filter(slug="iphone-17-promax").first()
        if not p:
            self.stdout.write("iPhone product not found.")
            return
        p.name = "iPhone 17 Pro Max"
        p.ram = "512GB"
        p.ssd = "1TB"
        p.cpu = ""
        p.display = ""
        p.save()
        Promotion.objects.filter(product=p).update(headline="iPhone 17 Pro Max")
        self.stdout.write(self.style.SUCCESS("iPhone listing cleaned. Add real specs in Admin > Products."))