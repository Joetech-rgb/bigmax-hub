from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.db import models
from django.utils import timezone


class Reseller(models.Model):
    STATUSES = [("pending", "Pending"), ("approved", "Approved"), ("rejected", "Rejected")]

    user = models.OneToOneField(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    full_name = models.CharField(max_length=120)
    phone = models.CharField(max_length=30)
    city = models.CharField(max_length=80, blank=True)
    social = models.CharField(max_length=120, blank=True)
    referral_code = models.CharField(max_length=30, unique=True, null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUSES, default="pending")
    commission_rate = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("5.00"))
    dpc_consent_at = models.DateTimeField(null=True, blank=True)
    last_active_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def is_cold(self):
        if self.status != "approved":
            return False
        last = self.last_active_at or self.created_at
        return timezone.now() - last > timedelta(days=14)

    def approve(self):
        self.status = "approved"
        if not self.referral_code:
            self.referral_code = f"R{1000 + self.pk}"
        self.save()

    def __str__(self):
        return f"{self.full_name} ({self.status})"