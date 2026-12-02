from django.conf import settings
from django.db import models


class Profile(models.Model):
    ROLES = [
        ("owner", "Owner"),
        ("sales_agent", "Sales Agent"),
        ("inventory_manager", "Inventory Manager"),
        ("reseller", "Reseller"),
    ]
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile")
    role = models.CharField(max_length=30, choices=ROLES, default="sales_agent")
    phone = models.CharField(max_length=30, blank=True)

    def __str__(self):
        return f"{self.user} ({self.role})"