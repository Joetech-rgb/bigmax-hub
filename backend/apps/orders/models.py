import re
from decimal import Decimal

from django.db import models, transaction
from django.db.models import F
from django.utils import timezone

from apps.catalog.models import Product
from apps.resellers.models import Reseller


def normalize_phone(p):
    digits = re.sub(r"\D", "", p or "")
    if digits.startswith("233"):
        digits = "0" + digits[3:]
    return digits


class Order(models.Model):
    CHANNELS = [("storefront", "Storefront"), ("whatsapp", "WhatsApp"), ("reseller", "Reseller")]
    METHODS = [("mtn", "MTN MoMo"), ("telecel", "Telecel Cash"), ("at", "AT Money"),
               ("card", "Card"), ("cash", "Cash"), ("bank", "Bank transfer")]
    PAYMENT = [("pending", "Pending"), ("paid", "Paid"), ("failed", "Failed"), ("refunded", "Refunded")]
    FULFILMENT = [("new", "New"), ("packed", "Packed"), ("out_for_delivery", "Out for delivery"),
                  ("delivered", "Delivered"), ("cancelled", "Cancelled")]

    order_number = models.CharField(max_length=20, unique=True, null=True, blank=True)
    channel = models.CharField(max_length=20, choices=CHANNELS, default="storefront")
    lead = models.ForeignKey("leads.Lead", null=True, blank=True, on_delete=models.SET_NULL)
    campaign = models.ForeignKey("campaigns.Campaign", null=True, blank=True, on_delete=models.SET_NULL)
    reseller = models.ForeignKey(Reseller, null=True, blank=True, on_delete=models.SET_NULL)

    customer_name = models.CharField(max_length=120)
    phone = models.CharField(max_length=30)
    email = models.EmailField(blank=True)
    address = models.TextField()

    payment_method = models.CharField(max_length=20, choices=METHODS, default="mtn")
    payment_status = models.CharField(max_length=20, choices=PAYMENT, default="pending")
    fulfilment_status = models.CharField(max_length=20, choices=FULFILMENT, default="new")
    total = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0"))
    discount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0"))
    delivery_fee = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0"))
    promo_code = models.CharField(max_length=30, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if not self.order_number:
            self.order_number = f"GH-{2000 + self.pk}"
            super().save(update_fields=["order_number"])

    @property
    def api_status(self):
        if self.payment_status == "pending":
            return "pending_payment"
        if self.payment_status == "failed":
            return "failed"
        return "paid" if self.fulfilment_status == "new" else self.fulfilment_status

    def mark_paid(self):
        """Idempotent. Called ONLY from the Paystack webhook (or admin for manual MoMo)."""
        with transaction.atomic():
            o = Order.objects.select_for_update().get(pk=self.pk)
            if o.payment_status in ("paid", "refunded") or o.fulfilment_status == "cancelled":
                return False
            now = timezone.now()
            o.payment_status = "paid"
            o.paid_at = now
            if o.promo_code:
                from apps.catalog.models import PromoCode
                PromoCode.objects.filter(code=o.promo_code).update(used_count=F("used_count") + 1)
            o.save(update_fields=["payment_status", "paid_at"])
            for it in o.items.all():
                if it.product_id:
                    Product.objects.filter(pk=it.product_id).update(stock=F("stock") - it.qty)
            if o.reseller_id:
                amount = ((o.total - o.delivery_fee) * o.reseller.commission_rate / Decimal(100)).quantize(Decimal("0.01"))
                Commission.objects.get_or_create(
                    order=o, defaults={"reseller": o.reseller, "amount_ghs": amount})
                Reseller.objects.filter(pk=o.reseller_id).update(last_active_at=now)
        self.refresh_from_db()
        return True

    def __str__(self):
        return f"{self.order_number} ({self.api_status})"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, null=True, on_delete=models.SET_NULL)
    name = models.CharField(max_length=160)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    qty = models.PositiveIntegerField(default=1)


class Commission(models.Model):
    PAYOUT = [("pending", "Pending"), ("paid", "Paid")]
    reseller = models.ForeignKey(Reseller, on_delete=models.CASCADE, related_name="commissions")
    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name="commission")
    amount_ghs = models.DecimalField(max_digits=10, decimal_places=2)
    payout_status = models.CharField(max_length=20, choices=PAYOUT, default="pending")
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)