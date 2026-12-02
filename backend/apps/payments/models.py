from django.db import models


class Payment(models.Model):
    STATUSES = [("pending", "Pending"), ("success", "Success"), ("failed", "Failed")]
    order = models.ForeignKey("orders.Order", on_delete=models.CASCADE, related_name="payments")
    provider = models.CharField(max_length=20, default="paystack")
    reference = models.CharField(max_length=80, unique=True)
    method = models.CharField(max_length=20, blank=True)
    amount_ghs = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=20, choices=STATUSES, default="pending")
    raw_json = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.reference} {self.status}"